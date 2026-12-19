import { ConsoleLogger, Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';
import * as dotenv from 'dotenv';
import { join, resolve } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import metadata from './metadata';
import cookieParser from 'cookie-parser';

// Load .env from the root of the monorepo
dotenv.config({ path: join(process.cwd(), '.env') });

/**
 * Custom logger to suppress verbose route mapping and dependency loading logs
 */
class QuietLogger extends ConsoleLogger {
  override log(message: string, context?: string) {
    if (
      context === 'RouterExplorer' ||
      context === 'RoutesResolver' ||
      context === 'InstanceLoader'
    ) {
      return; // Suppress these specific contexts
    }
    super.log(message, context);
  }

  override warn(message: string, context?: string) {
    if (context === 'LegacyRouteConverter') {
      return; // Suppress the path-to-regexp asterisk warnings too if desired
    }
    super.warn(message, context);
  }
}

async function bootstrap() {
  // 2. Add the Generic Type here <NestExpressApplication>
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new QuietLogger(),
  });

  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  app.use(cookieParser());

  // 1. Get the path from .env (e.g., "../../development/images")
  const rawLocation = process.env['UPLOAD_LOCATION'];

  // 2. Resolve it relative to the Monorepo Root (where the app is running)
  const uploadPath = resolve(process.cwd(), rawLocation ?? '');

  app.useStaticAssets(uploadPath, {
    prefix: '/assets/',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strips out properties that aren't in the DTO
      forbidNonWhitelisted: true, // Throws error if extra properties are sent
      transform: true, // Automatically transforms payloads to match DTO types
    }),
  );

  // Enable CORS so your Angular app can talk to the backend
  app.enableCors({
    origin: process.env['FRONTEND_ORIGIN'] || 'http://localhost:4200',
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('BookStore API')
    .setDescription('The API description for our BookStore')
    .setVersion('1.0')
    .addBearerAuth() // Optional: if you use JWT auth
    .build();

  // SWC can't run the @nestjs/swagger TS plugin, so DTO properties come from
  // the generated metadata.ts (nx run backend:swagger-metadata).
  await SwaggerModule.loadPluginMetadata(metadata);

  const documentFactory = () => SwaggerModule.createDocument(app, config);

  // This serves the interactive Swagger UI at /api-docs
  SwaggerModule.setup('api-docs', app, documentFactory);

  const port = process.env['PORT'] || 3000;
  await app.listen(port);
  Logger.log(
    `🚀 Application is running on: http://localhost:${port}/${globalPrefix}`,
  );
}

bootstrap();
