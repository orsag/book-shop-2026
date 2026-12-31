import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  Patch,
  Request,
  UseGuards,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateFavoritesDto } from './dto/update-favorites.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { RequestWithUser } from '@book-store-2026/libs';

const COOKIE_NAME = 'access_token';
const COOKIE_MAX_AGE = 60 * 60 * 1000; // 1 hour

function authCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env['NODE_ENV'] === 'production',
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, access_token } = await this.authService.login(loginDto);
    res.cookie(COOKIE_NAME, access_token, authCookieOptions());
    return { user };
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() registerDto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.authService.register(registerDto);
    // Auto-login: sign a token and set cookie so user is immediately authenticated
    const access_token = await this.authService.signToken(user);
    res.cookie(COOKIE_NAME, access_token, authCookieOptions());
    return { user };
  }

  @UseGuards(JwtAuthGuard)
  @Get('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Request() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    return this.authService.logout(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getUser(@Request() req: RequestWithUser) {
    return this.authService.findById(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('favorites')
  async updateFavorites(
    @Request() req: RequestWithUser,
    @Body() body: UpdateFavoritesDto,
  ) {
    return this.authService.updateFavorites(req.user.userId, body.favorites);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('update')
  async updateProfile(
    @Request() req: RequestWithUser,
    @Body() body: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(req.user.userId, body.updates);
  }
}
