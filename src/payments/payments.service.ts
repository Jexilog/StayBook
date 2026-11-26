import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../entities/payment.entity.js';
import { Reservation } from '../entities/reservation.entity.js';
import { ReservationRoom } from '../entities/reservation-room.entity.js';
import { Room } from '../entities/room.entity.js';
import { occupyRooms, releaseRooms } from '../reservations/room-status.js';
import { isStaff } from '../auth/roles.js';
import type { AuthUser } from '../auth/roles.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { UpdatePaymentDto } from './dto/update-payment.dto.js';

const round2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    @InjectRepository(Reservation)
    private readonly reservations: Repository<Reservation>,
    @InjectRepository(ReservationRoom)
    private readonly reservationRooms: Repository<ReservationRoom>,
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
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

  // Customers pay for their own reservations (recorded as Pending until staff
  // verify it). Staff can record a payment for any reservation.
  async create(dto: CreatePaymentDto, user: AuthUser): Promise<Payment> {
    const reservation = await this.reservations.findOne({
      where: { ReservationID: dto.ReservationID },
    });
    if (!reservation) {
      throw new NotFoundException(`Reservation ${dto.ReservationID} not found`);
    }

    const staff = isStaff(user.role);
    if (!staff && reservation.UserID !== user.userId) {
      throw new ForbiddenException(
        'You can only pay for your own reservations',
      );
    }
    if (!staff && dto.PaymentStatus && dto.PaymentStatus !== 'Pending') {
      throw new ForbiddenException(
        'Only staff can mark a payment as Paid, Failed or Refunded',
      );
    }

    if (['Cancelled', 'Completed'].includes(reservation.BookingStatus)) {
      throw new ConflictException(
        `Cannot record a payment on a ${reservation.BookingStatus.toLowerCase()} reservation`,
      );
    }
    if (!(reservation.TotalAmount > 0)) {
      throw new ConflictException(
        'This reservation has no rooms yet. Assign a room before paying',
      );
    }

    const balance = await this.remainingBalance(reservation);
    if (balance <= 0) {
      throw new ConflictException(
        'This reservation is already paid or has a payment awaiting verification',
      );
    }
    // The amount must cover the whole balance before it is accepted.
    if (round2(dto.Amount) < balance) {
      throw new BadRequestException(
        `Insufficient amount. You must pay ${balance.toFixed(2)}`,
      );
    }
    if (dto.Amount > balance) {
      throw new BadRequestException(
        `Amount exceeds the remaining balance of ${balance.toFixed(2)}`,
      );
    }

    const payment = await this.payments.save(
      this.payments.create({
        ReservationID: dto.ReservationID,
        Amount: dto.Amount,
        PaymentMethod: dto.PaymentMethod,
        PaymentStatus: staff ? (dto.PaymentStatus ?? 'Paid') : 'Pending',
        TransactionReference: dto.TransactionReference ?? null,
      }),
    );

    if (payment.PaymentStatus === 'Paid') {
      await this.confirmIfFullyPaid(reservation);
    }
    return payment;
  }

  // Staff verify, fail, or refund a payment.
  async update(id: number, dto: UpdatePaymentDto): Promise<Payment> {
    const payment = await this.payments.findOne({ where: { PaymentID: id } });
    if (!payment) throw new NotFoundException(`Payment ${id} not found`);

    const reservation = await this.reservations.findOne({
      where: { ReservationID: payment.ReservationID },
    });
    if (!reservation) {
      throw new NotFoundException(
        `Reservation ${payment.ReservationID} not found`,
      );
    }
    const previousStatus = payment.PaymentStatus;

    // Verify the amount against the total before accepting it as Paid.
    if (dto.PaymentStatus === 'Paid' && previousStatus !== 'Paid') {
      if (['Cancelled', 'Completed'].includes(reservation.BookingStatus)) {
        throw new ConflictException(
          `Cannot accept a payment on a ${reservation.BookingStatus.toLowerCase()} reservation`,
        );
      }
      const due = round2(
        reservation.TotalAmount - (await this.totalPaid(reservation, id)),
      );
      if (round2(payment.Amount) !== due) {
        throw new BadRequestException(
          `Payment of ${payment.Amount.toFixed(2)} does not match the amount due of ${due.toFixed(2)}`,
        );
      }
    }

    payment.PaymentStatus = dto.PaymentStatus;
    if (dto.TransactionReference !== undefined) {
      payment.TransactionReference = dto.TransactionReference;
    }
    const saved = await this.payments.save(payment);

    if (saved.PaymentStatus === 'Paid') {
      await this.confirmIfFullyPaid(reservation);
    } else if (previousStatus === 'Paid') {
      await this.revertIfUnderpaid(reservation);
    }
    return saved;
  }

  // Total minus every payment that is Pending or Paid.
  private async remainingBalance(reservation: Reservation): Promise<number> {
    const existing = await this.payments.find({
      where: { ReservationID: reservation.ReservationID },
    });
    const committed = existing
      .filter(
        (p) => p.PaymentStatus === 'Pending' || p.PaymentStatus === 'Paid',
      )
      .reduce((sum, p) => sum + p.Amount, 0);
    return round2(reservation.TotalAmount - committed);
  }

  // Sum of Paid payments, optionally leaving one payment out.
  private async totalPaid(
    reservation: Reservation,
    excludePaymentId?: number,
  ): Promise<number> {
    const existing = await this.payments.find({
      where: { ReservationID: reservation.ReservationID },
    });
    return round2(
      existing
        .filter(
          (p) => p.PaymentStatus === 'Paid' && p.PaymentID !== excludePaymentId,
        )
        .reduce((sum, p) => sum + p.Amount, 0),
    );
  }

  // Fully paid: the booking is Confirmed and its rooms become Occupied.
  private async confirmIfFullyPaid(reservation: Reservation) {
    if (!['Pending', 'Confirmed'].includes(reservation.BookingStatus)) return;
    if ((await this.totalPaid(reservation)) < reservation.TotalAmount) return;

    await this.reservations.update(
      { ReservationID: reservation.ReservationID },
      { BookingStatus: 'Confirmed' },
    );
    await occupyRooms(
      this.reservationRooms,
      this.rooms,
      reservation.ReservationID,
    );
  }

  // A refunded or failed payment undoes the confirmation and frees the rooms.
  private async revertIfUnderpaid(reservation: Reservation) {
    if (reservation.BookingStatus !== 'Confirmed') return;
    if ((await this.totalPaid(reservation)) >= reservation.TotalAmount) return;

    await this.reservations.update(
      { ReservationID: reservation.ReservationID },
      { BookingStatus: 'Pending' },
    );
    await releaseRooms(
      this.reservationRooms,
      this.rooms,
      reservation.ReservationID,
    );
  }
}
