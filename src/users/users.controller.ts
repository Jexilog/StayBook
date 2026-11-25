import {
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { isStaff } from '../auth/roles.js';
import type { AuthUser } from '../auth/roles.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // GET /api/v1/users/:userId  (the user themself, or staff)
  @UseGuards(JwtAuthGuard)
  @Get(':userId')
  async findOne(
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentUser() requester: AuthUser,
  ) {
    if (!isStaff(requester.role) && requester.userId !== userId) {
      throw new ForbiddenException('You can only view your own profile');
    }

    const user = await this.usersService.findById(userId);
    if (!user) throw new NotFoundException(`No user exists with ID ${userId}`);

    return {
      success: true,
      data: {
        UserID: user.UserID,
        FullName: user.FullName,
        Email: user.Email,
        PhoneNo: user.PhoneNo,
        Role: user.Role,
        CreatedAt: user.CreatedAt,
      },
    };
  }
}
