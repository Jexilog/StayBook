import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  let controller: UsersController;
  const usersService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    updateRole: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  const admin = { userId: 1, email: 'a@x.com', role: 'Admin' };
  const customer = { userId: 7, email: 'c@x.com', role: 'Customer' };

  it('stops an admin from changing their own role', async () => {
    await expect(
      controller.updateRole(1, { role: 'Customer' }, admin),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(usersService.updateRole).not.toHaveBeenCalled();
  });

  it('lets an admin change another user role', async () => {
    usersService.updateRole.mockResolvedValue({ UserID: 7, Role: 'Staff' });
    const result = await controller.updateRole(7, { role: 'Staff' }, admin);
    expect(result.data.Role).toBe('Staff');
  });

  it('stops a customer from viewing another profile', async () => {
    await expect(controller.findOne(8, customer)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('never returns the password hash', async () => {
    usersService.findAll.mockResolvedValue([
      { UserID: 1, Email: 'a@x.com', Password: 'HASH', Role: 'Admin' },
    ]);
    const result = await controller.findAll({});
    expect(result.data[0]).not.toHaveProperty('Password');
  });
});
