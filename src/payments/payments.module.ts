import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from '../entities/payment.entity.js';
import { Reservation } from '../entities/reservation.entity.js';
import { ReservationRoom } from '../entities/reservation-room.entity.js';
import { Room } from '../entities/room.entity.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, Reservation, ReservationRoom, Room]),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
