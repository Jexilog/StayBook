import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reservation } from '../entities/reservation.entity.js';
import { ReservationRoom } from '../entities/reservation-room.entity.js';
import { Room } from '../entities/room.entity.js';
import { User } from '../entities/user.entity.js';
import { ReservationsController } from './reservations.controller.js';
import { ReservationRoomsController } from './reservation-rooms.controller.js';
import { ReservationsService } from './reservations.service.js';
import { ReservationRoomsService } from './reservation-rooms.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reservation, ReservationRoom, Room, User]),
  ],
  controllers: [ReservationsController, ReservationRoomsController],
  providers: [ReservationsService, ReservationRoomsService],
})
export class ReservationsModule {}
