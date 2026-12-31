import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto';
import { ProfileUpdatesDto } from './dto/update-profile.dto';
import { omit } from 'es-toolkit';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const hash = await bcrypt.hash(dto.password, 10);
    try {
      const user = await this.prisma.user.create({
        data: { email: dto.email, username: dto.username, password: hash },
      });
      return omit(user, ['password']);
    } catch {
      throw new ConflictException('Username or email already exists');
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
      omit: { password: false },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isMatch = await bcrypt.compare(dto.password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    const payload = {
      sub: user.id,
      email: user.email,
      username: user.username,
      isAdmin: user.isAdmin,
    };

    return {
      user: omit(user, ['password']),
      access_token: await this.jwtService.signAsync(payload),
    };
  }

  // Look users up by ID: unlike the username in the token, it never changes
  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException('User not found');
    }
    return omit(user, ['password']);
  }

  async logout(id: string) {
    // Prisma queries are lazy - without await this update never runs.
    // If the user no longer exists, PrismaExceptionFilter returns 404 (P2025).
    const user = await this.prisma.user.update({
      where: { id },
      data: { lastLogin: new Date() },
    });

    return {
      message: `User ${user.username} logged out successfully`,
      timestamp: new Date(),
    };
  }

  async updateFavorites(id: string, favorites: string[]) {
    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: { favorites },
    });
    return omit(updatedUser, ['password']);
  }

  async signToken(user: {
    id: string;
    email: string;
    username: string;
    isAdmin: boolean;
  }) {
    const payload = {
      sub: user.id,
      email: user.email,
      username: user.username,
      isAdmin: user.isAdmin,
    };
    return this.jwtService.signAsync(payload);
  }

  async updateProfile(id: string, updates: ProfileUpdatesDto) {
    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: {
        email: updates.email,
        phoneNumber: updates.phoneNumber,
        theme: updates.theme,
        // isAdmin and favorites are NEVER touched here
      },
    });
    return omit(updatedUser, ['password']);
  }
}
