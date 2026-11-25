import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ReservationRoomsService } from './reservation-rooms.service.js';
import { CreateReservationRoomDto } from './dto/create-reservation-room.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/roles.js';

@UseGuards(JwtAuthGuard)
@Controller('reservation-rooms')
export class ReservationRoomsController {
  constructor(
    private readonly reservationRoomsService: ReservationRoomsService,
  ) {}

  // POST /api/v1/reservation-rooms
  @Post()
  async create(
    @Body() dto: CreateReservationRoomDto,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.reservationRoomsService.create(dto, user),
    };
  }
}
