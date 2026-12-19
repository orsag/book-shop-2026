/**
 * Generates apps/backend/src/metadata.ts for @nestjs/swagger.
 *
 * Why: the backend is built with SWC, which cannot run TypeScript
 * transformers, so the `@nestjs/swagger/plugin` transformer (which infers
 * DTO properties from class fields + class-validator decorators) never runs.
 * Without it every DTO shows up in /api-docs-json as `properties: {}` and
 * orval generates `[key: string]: unknown` types.
 *
 * This is Nest's documented SWC workaround: run the plugin as a separate
 * step, write the result to metadata.ts and load it in main.ts with
 * `SwaggerModule.loadPluginMetadata(metadata)`.
 *
 * Run from the workspace root: `nx run backend:swagger-metadata`
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PluginMetadataGenerator } from '@nestjs/cli/lib/compiler/plugins/plugin-metadata-generator.js';
import { ReadonlyVisitor } from '@nestjs/swagger/plugin';

const backendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = resolve(backendRoot, 'src');

new PluginMetadataGenerator().generate({
  visitors: [
    new ReadonlyVisitor({
      pathToSource: srcDir,
      introspectComments: true,
      // Same options the old webpack transformer used (commit a193787)
      classValidatorShim: true,
      dtoFileNameSuffix: ['.dto.ts', '.entity.ts'],
    }),
  ],
  outputDir: srcDir,
  filename: 'metadata.ts',
  watch: false,
  tsconfigPath: resolve(backendRoot, 'tsconfig.app.json'),
});
