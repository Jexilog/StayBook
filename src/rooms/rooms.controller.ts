import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RoomsService } from './rooms.service.js';
import { QueryRoomsDto } from './dto/query-rooms.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Role } from '../auth/roles.js';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  // GET /api/v1/rooms?roomTypeId=1&status=Available (public)
  @Get()
  async findAll(@Query() query: QueryRoomsDto) {
    return { success: true, data: await this.roomsService.findAll(query) };
  }

  // GET /api/v1/rooms/:roomId (public)
  @Get(':roomId')
  async findOne(@Param('roomId', ParseIntPipe) roomId: number) {
    return { success: true, data: await this.roomsService.findOne(roomId) };
  }

  // POST /api/v1/rooms (admin)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Post()
  async create(@Body() dto: CreateRoomDto) {
    return { success: true, data: await this.roomsService.create(dto) };
  }

  // PATCH /api/v1/rooms/:roomId (admin)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Patch(':roomId')
  async update(
    @Param('roomId', ParseIntPipe) roomId: number,
    @Body() dto: UpdateRoomDto,
  ) {
    return { success: true, data: await this.roomsService.update(roomId, dto) };
  }

  // DELETE /api/v1/rooms/:roomId (admin)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Delete(':roomId')
  @HttpCode(204)
  async remove(@Param('roomId', ParseIntPipe) roomId: number) {
    await this.roomsService.remove(roomId);
  }
}
