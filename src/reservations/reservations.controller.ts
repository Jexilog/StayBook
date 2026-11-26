import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ReservationsService } from './reservations.service.js';
import { ReservationRoomsService } from './reservation-rooms.service.js';
import { QueryReservationsDto } from './dto/query-reservations.dto.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { ReplaceReservationDto } from './dto/replace-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/roles.js';

@UseGuards(JwtAuthGuard)
@Controller('reservations')
export class ReservationsController {
  constructor(
    private readonly reservationsService: ReservationsService,
    private readonly reservationRoomsService: ReservationRoomsService,
  ) {}

  // POST /api/v1/reservations
  @Post()
  async create(
    @Body() dto: CreateReservationDto,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.reservationsService.create(dto, user),
    };
  }

  // GET /api/v1/reservations?userId=7
  @Get()
  async findAll(
    @Query() query: QueryReservationsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.reservationsService.findAll(user, query.userId),
    };
  }

  // GET /api/v1/reservations/:reservationId
  @Get(':reservationId')
  async findOne(
    @Param('reservationId', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.reservationsService.findOneFor(id, user),
    };
  }

  // PUT /api/v1/reservations/:reservationId
  @Put(':reservationId')
  async replace(
    @Param('reservationId', ParseIntPipe) id: number,
    @Body() dto: ReplaceReservationDto,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.reservationsService.replace(id, dto, user),
    };
  }

  // PATCH /api/v1/reservations/:reservationId
  @Patch(':reservationId')
  async update(
    @Param('reservationId', ParseIntPipe) id: number,
    @Body() dto: UpdateReservationDto,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.reservationsService.update(id, dto, user),
    };
  }

  // GET /api/v1/reservations/:reservationId/reservation-rooms
  @Get(':reservationId/reservation-rooms')
  async findRooms(
    @Param('reservationId', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: await this.reservationRoomsService.findByReservation(id, user),
    };
  }
}
