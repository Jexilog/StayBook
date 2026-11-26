import {
  Injectable,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, timingSafeEqual } from 'node:crypto';
import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { Role } from './roles.js';

const digest = (value: string) => createHash('sha256').update(value).digest();

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // Staff accounts can only be self-registered with the secret staff code.
  private assertStaffCode(code?: string) {
    const expected = this.config.get<string>('STAFF_REGISTRATION_CODE');
    if (!expected) {
      throw new ForbiddenException('Staff registration is not enabled');
    }
    if (!code || !timingSafeEqual(digest(code), digest(expected))) {
      throw new ForbiddenException('Invalid staff registration code');
    }
  }

  // REGISTER
  async register(dto: RegisterDto) {
    const role = dto.role ?? Role.Customer;
    if (role === Role.Staff) this.assertStaffCode(dto.staffCode);

    const existingUser = await this.usersService.findByEmail(dto.email);

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    let user;
    try {
      user = await this.usersService.create(
        dto.fullName,
        dto.email,
        hashedPassword,
        role,
      );
    } catch (err: any) {
      // Two simultaneous registrations can both pass the check above;
      // the unique index on Email then rejects the second one.
      if (
        err?.code === 'ER_DUP_ENTRY' ||
        err?.driverError?.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('Email is already registered');
      }
      throw err;
    }

    return {
      message: 'Registration successful',
      user: {
        id: user.UserID,
        fullName: user.FullName,
        email: user.Email,
        role: user.Role,
      },
    };
  }

  // LOGIN
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordIsValid = await bcrypt.compare(dto.password, user.Password);

    if (!passwordIsValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = {
      sub: user.UserID,
      email: user.Email,
      role: user.Role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Login successful',
      access_token: accessToken,
      user: {
        id: user.UserID,
        fullName: user.FullName,
        email: user.Email,
        role: user.Role,
      },
    };
  }
}
