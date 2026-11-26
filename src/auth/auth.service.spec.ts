import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';

describe('AuthService', () => {
  let service: AuthService;
  const usersService = { findByEmail: vi.fn(), create: vi.fn() };
  const jwtService = { signAsync: vi.fn() };
  const config = { get: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects registration with an existing email', async () => {
    usersService.findByEmail.mockResolvedValue({ UserID: 1 });
    await expect(
      service.register({
        fullName: 'A',
        email: 'a@x.com',
        password: 'password1',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('turns a duplicate-key race into a ConflictException', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.create.mockRejectedValue({ code: 'ER_DUP_ENTRY' });
    await expect(
      service.register({
        fullName: 'A',
        email: 'a@x.com',
        password: 'password1',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects login with a wrong password', async () => {
    usersService.findByEmail.mockResolvedValue({
      UserID: 1,
      Password: await bcrypt.hash('right-password', 4),
    });
    await expect(
      service.login({ email: 'a@x.com', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns a token on valid login', async () => {
    usersService.findByEmail.mockResolvedValue({
      UserID: 1,
      FullName: 'A',
      Email: 'a@x.com',
      Role: 'Customer',
      Password: await bcrypt.hash('right-password', 4),
    });
    jwtService.signAsync.mockResolvedValue('token');
    const result = await service.login({
      email: 'a@x.com',
      password: 'right-password',
    });
    expect(result.access_token).toBe('token');
  });

  describe('staff registration', () => {
    const staffDto = {
      fullName: 'S',
      email: 's@x.com',
      password: 'password1',
      role: 'Staff',
    };

    it('creates a Customer when no role is given', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue({ UserID: 1, Role: 'Customer' });
      await service.register({
        fullName: 'A',
        email: 'a@x.com',
        password: 'password1',
      });
      expect(usersService.create).toHaveBeenCalledWith(
        'A',
        'a@x.com',
        expect.any(String),
        'Customer',
      );
    });

    it('creates a Staff account with the right staff code', async () => {
      config.get.mockReturnValue('SECRET-CODE');
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue({ UserID: 2, Role: 'Staff' });
      const result = await service.register({
        ...staffDto,
        staffCode: 'SECRET-CODE',
      });
      expect(result.user.role).toBe('Staff');
    });

    it('rejects a wrong or missing staff code', async () => {
      config.get.mockReturnValue('SECRET-CODE');
      await expect(
        service.register({ ...staffDto, staffCode: 'nope' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(service.register(staffDto)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(usersService.create).not.toHaveBeenCalled();
    });

    it('rejects staff registration when no code is configured', async () => {
      config.get.mockReturnValue(undefined);
      await expect(
        service.register({ ...staffDto, staffCode: 'anything' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});
