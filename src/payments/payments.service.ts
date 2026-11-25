import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../entities/payment.entity.js';
import { Reservation } from '../entities/reservation.entity.js';
import { isStaff } from '../auth/roles.js';
import type { AuthUser } from '../auth/roles.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    @InjectRepository(Reservation)
    private readonly reservations: Repository<Reservation>,
  ) {}

  // Staff see all payments; customers only payments on their own reservations.
  async findAll(user: AuthUser, reservationId?: number): Promise<Payment[]> {
    if (reservationId !== undefined) {
      const reservation = await this.reservations.findOne({
        where: { ReservationID: reservationId },
      });
      if (!reservation) {
        throw new NotFoundException(`Reservation ${reservationId} not found`);
      }
      if (!isStaff(user.role) && reservation.UserID !== user.userId) {
        throw new ForbiddenException('You cannot access this reservation');
      }
      return this.payments.find({
        where: { ReservationID: reservationId },
        order: { PaymentID: 'DESC' },
      });
    }

    return this.payments.find({
      where: isStaff(user.role) ? {} : { reservation: { UserID: user.userId } },
      order: { PaymentID: 'DESC' },
    });
  }

  async findOne(id: number, user: AuthUser): Promise<Payment> {
    const payment = await this.payments.findOne({
      where: { PaymentID: id },
      relations: { reservation: true },
    });
    if (!payment) throw new NotFoundException(`Payment ${id} not found`);

    if (!isStaff(user.role) && payment.reservation?.UserID !== user.userId) {
      throw new ForbiddenException('You cannot access this payment');
    }

    const { reservation: _omit, ...data } = payment;
    return data as Payment;
  }

  async create(dto: CreatePaymentDto): Promise<Payment> {
    const reservation = await this.reservations.findOne({
      where: { ReservationID: dto.ReservationID },
    });
    if (!reservation) {
      throw new NotFoundException(`Reservation ${dto.ReservationID} not found`);
    }
    if (reservation.BookingStatus === 'Cancelled') {
      throw new ConflictException(
        'Cannot record a payment on a cancelled reservation',
      );
    }

    const payment = this.payments.create({
      ReservationID: dto.ReservationID,
      Amount: dto.Amount,
      PaymentMethod: dto.PaymentMethod,
      PaymentStatus: dto.PaymentStatus ?? 'Paid',
      TransactionReference: dto.TransactionReference ?? null,
    });
    return this.payments.save(payment);
  }
}
