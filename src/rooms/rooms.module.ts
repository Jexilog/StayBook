import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Room } from '../entities/room.entity.js';
import { RoomType } from '../entities/room-type.entity.js';
import { ReservationRoom } from '../entities/reservation-room.entity.js';
import { RoomsController } from './rooms.controller.js';
import { RoomsService } from './rooms.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Room, RoomType, ReservationRoom])],
  controllers: [RoomsController],
  providers: [RoomsService],
})
export class RoomsModule {}
