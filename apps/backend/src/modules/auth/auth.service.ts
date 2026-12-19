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
    const username = dto.username.toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { username },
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

  async findByUsername(username: string) {
    const user = await this.prisma.user.findUnique({
      where: { username: username.toLowerCase() },
    });

    if (!user) {
      throw new NotFoundException(`User ${username} not found`);
    }
    return omit(user, ['password']);
  }

  async logout(username: string) {
    // Logic: Ensure the user actually exists before "logging out"
    const user = await this.prisma.user.findUnique({
      where: { username: username.toLowerCase() },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Prisma queries are lazy - without await this update never runs
    await this.prisma.user.update({
      where: { username: username.toLowerCase() },
      data: {
        lastLogin: new Date(),
      },
    });

    return {
      message: `User ${username} logged out successfully`,
      timestamp: new Date(),
    };
  }

  async updateFavorites(username: string, favorites: string[]) {
    const updatedUser = await this.prisma.user.update({
      where: { username: username.toLowerCase() },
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

  async updateProfile(
    username: string,
    updates: { email?: string; phoneNumber?: string; theme?: string },
  ) {
    const updatedUser = await this.prisma.user.update({
      where: { username: username.toLowerCase() },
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
