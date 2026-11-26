import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { RoomTypesService } from './room-types.service.js';
import { CreateRoomTypeDto } from './dto/create-room-type.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Role } from '../auth/roles.js';

@Controller('room-types')
export class RoomTypesController {
  constructor(private readonly roomTypesService: RoomTypesService) {}

  // GET /api/v1/room-types (public)
  @Get()
  async findAll() {
    const roomTypes = await this.roomTypesService.findAll();
    return { success: true, data: roomTypes };
  }

  // POST /api/v1/room-types (admin)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Post()
  async create(@Body() dto: CreateRoomTypeDto) {
    const roomType = await this.roomTypesService.create(dto);
    return { success: true, data: roomType };
  }
}
