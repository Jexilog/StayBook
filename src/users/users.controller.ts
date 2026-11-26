import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { QueryUsersDto } from './dto/query-users.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Role, isStaff } from '../auth/roles.js';
import type { AuthUser } from '../auth/roles.js';
import type { User } from '../entities/user.entity.js';

// Never expose the password hash.
const toProfile = (user: User) => ({
  UserID: user.UserID,
  FullName: user.FullName,
  Email: user.Email,
  PhoneNo: user.PhoneNo,
  Role: user.Role,
  CreatedAt: user.CreatedAt,
});

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // POST /api/v1/users (staff) - create an account, e.g. for a walk-in guest.
  // Staff can only create Customers; only an admin can create Staff/Admin accounts.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Staff)
  @Post()
  async create(@Body() dto: CreateUserDto, @CurrentUser() requester: AuthUser) {
    const role = dto.role ?? Role.Customer;
    if (role !== Role.Customer && requester.role !== Role.Admin) {
      throw new ForbiddenException(
        'Only admins can create staff or admin accounts',
      );
    }

    const user = await this.usersService.createByAdmin({ ...dto, role });
    return { success: true, data: toProfile(user) };
  }

  // GET /api/v1/users?role=Customer (staff) - browse user records
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Staff)
  @Get()
  async findAll(@Query() query: QueryUsersDto) {
    const users = await this.usersService.findAll(query.role);
    return { success: true, data: users.map(toProfile) };
  }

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

    return { success: true, data: toProfile(user) };
  }

  // PATCH /api/v1/users/:userId/role (admin)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Patch(':userId/role')
  async updateRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() admin: AuthUser,
  ) {
    // Stops the last admin from locking everyone out by demoting themselves.
    if (admin.userId === userId) {
      throw new ForbiddenException('You cannot change your own role');
    }

    const user = await this.usersService.updateRole(userId, dto.role);
    return { success: true, data: toProfile(user) };
  }
}
