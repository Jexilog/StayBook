import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { Repository } from 'typeorm';
import { Reservation } from '../entities/reservation.entity.js';
import { ReservationRoom } from '../entities/reservation-room.entity.js';
import { User } from '../entities/user.entity.js';
import { Room } from '../entities/room.entity.js';
import { releaseRooms } from './room-status.js';
import { isStaff } from '../auth/roles.js';
import type { AuthUser } from '../auth/roles.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { ReplaceReservationDto } from './dto/replace-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';

// Reservations in these states can no longer be edited or get rooms.
export const LOCKED_STATUSES = ['Cancelled', 'Completed'];

export const dateOnly = (value: string) => value.slice(0, 10);

export const nightsBetween = (checkIn: string, checkOut: string) =>
  Math.round(
    (Date.parse(dateOnly(checkOut)) - Date.parse(dateOnly(checkIn))) /
      86_400_000,
  );

export const round2 = (n: number) => Math.round(n * 100) / 100;

const newBookingReference = () =>
  `BK-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(
    3,
  )
    .toString('hex')
    .toUpperCase()}`;

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservations: Repository<Reservation>,
    @InjectRepository(ReservationRoom)
    private readonly reservationRooms: Repository<ReservationRoom>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
  ) {}

  // Staff see everything (optionally for one user); customers only see their own.
  findAll(user: AuthUser, userId?: number): Promise<Reservation[]> {
    if (!isStaff(user.role) && userId !== undefined && userId !== user.userId) {
      throw new ForbiddenException('You can only view your own reservations');
    }

    const ownerId = isStaff(user.role) ? userId : user.userId;
    return this.reservations.find({
      where: ownerId === undefined ? {} : { UserID: ownerId },
      order: { ReservationID: 'DESC' },
    });
  }

  // Loads a reservation and checks the requester may access it.
  async findOneFor(id: number, user: AuthUser): Promise<Reservation> {
    const reservation = await this.reservations.findOne({
      where: { ReservationID: id },
    });
    if (!reservation)
      throw new NotFoundException(`Reservation ${id} not found`);

    if (!isStaff(user.role) && reservation.UserID !== user.userId) {
      throw new ForbiddenException('You cannot access this reservation');
    }
    return reservation;
  }

  async create(
    dto: CreateReservationDto,
    user: AuthUser,
  ): Promise<Reservation> {
    let ownerId = user.userId;

    if (dto.UserID !== undefined && dto.UserID !== user.userId) {
      if (!isStaff(user.role)) {
        throw new ForbiddenException(
          'Only staff can create reservations for other users',
        );
      }
      const owner = await this.users.findOne({ where: { UserID: dto.UserID } });
      if (!owner) throw new NotFoundException(`User ${dto.UserID} not found`);
      ownerId = dto.UserID;
    }

    if (
      dto.BookingStatus !== undefined &&
      dto.BookingStatus !== 'Pending' &&
      !isStaff(user.role)
    ) {
      throw new ForbiddenException('Only staff can set the booking status');
    }

    this.assertDateRange(dto.CheckInDate, dto.CheckOutDate);

    const reservation = this.reservations.create({
      UserID: ownerId,
      BookingStatus: dto.BookingStatus ?? 'Pending',
      BookingReference: newBookingReference(),
      CheckInDate: dateOnly(dto.CheckInDate),
      CheckOutDate: dateOnly(dto.CheckOutDate),
      NumberOfGuests: dto.NumberOfGuests,
      TotalAmount: 0,
    });
    return this.reservations.save(reservation);
  }

  // PUT
  replace(id: number, dto: ReplaceReservationDto, user: AuthUser) {
    return this.apply(id, dto, user);
  }

  // PATCH
  update(id: number, dto: UpdateReservationDto, user: AuthUser) {
    return this.apply(id, dto, user);
  }

  private async apply(
    id: number,
    dto: UpdateReservationDto,
    user: AuthUser,
  ): Promise<Reservation> {
    const reservation = await this.findOneFor(id, user);

    if (LOCKED_STATUSES.includes(reservation.BookingStatus)) {
      throw new ConflictException(
        `A ${reservation.BookingStatus.toLowerCase()} reservation cannot be modified`,
      );
    }

    // Customers may cancel their own booking; other status changes are staff-only.
    if (
      dto.BookingStatus !== undefined &&
      dto.BookingStatus !== reservation.BookingStatus &&
      !isStaff(user.role) &&
      dto.BookingStatus !== 'Cancelled'
    ) {
      throw new ForbiddenException('Only staff can change the status');
    }

    const checkIn = dateOnly(dto.CheckInDate ?? reservation.CheckInDate);
    const checkOut = dateOnly(dto.CheckOutDate ?? reservation.CheckOutDate);
    this.assertDateRange(checkIn, checkOut);

    const datesChanged =
      checkIn !== dateOnly(reservation.CheckInDate) ||
      checkOut !== dateOnly(reservation.CheckOutDate);

    let assigned: ReservationRoom[] = [];
    if (datesChanged) {
      assigned = await this.reservationRooms.find({
        where: { ReservationID: id },
      });
      // New dates must not clash with other bookings of the assigned rooms.
      for (const a of assigned) {
        if (await this.hasRoomConflict(a.RoomID, checkIn, checkOut, id)) {
          throw new ConflictException(
            'An assigned room is already booked for the new dates',
          );
        }
      }
    }

    reservation.CheckInDate = checkIn;
    reservation.CheckOutDate = checkOut;
    if (dto.NumberOfGuests !== undefined) {
      reservation.NumberOfGuests = dto.NumberOfGuests;
    }
    if (dto.BookingStatus !== undefined) {
      reservation.BookingStatus = dto.BookingStatus;
    }
    await this.reservations.save(reservation);

    // Cancelled, Completed or back to Pending: free the rooms.
    if (
      dto.BookingStatus !== undefined &&
      dto.BookingStatus !== 'Confirmed'
    ) {
      await releaseRooms(this.reservationRooms, this.rooms, id);
    }

    // Dates changed: recompute nights, subtotals and the total.
    if (assigned.length > 0) {
      const nights = nightsBetween(checkIn, checkOut);
      for (const a of assigned) {
        a.NumberOfNights = nights;
        a.Subtotal = round2(a.NightlyRate * nights);
      }
      await this.reservationRooms.save(assigned);
      reservation.TotalAmount = await this.recalculateTotal(id);
    }

    return reservation;
  }

  // Is the room booked by another active reservation overlapping these dates?
  async hasRoomConflict(
    roomId: number,
    checkIn: string,
    checkOut: string,
    excludeReservationId?: number,
  ): Promise<boolean> {
    const qb = this.reservationRooms
      .createQueryBuilder('rr')
      .innerJoin(Reservation, 'res', 'res.ReservationID = rr.ReservationID')
      .where('rr.RoomID = :roomId', { roomId })
      .andWhere('res.BookingStatus NOT IN (:...inactive)', {
        inactive: LOCKED_STATUSES,
      })
      .andWhere('res.CheckInDate < :checkOut', { checkOut })
      .andWhere('res.CheckOutDate > :checkIn', { checkIn });

    if (excludeReservationId !== undefined) {
      qb.andWhere('rr.ReservationID != :excludeId', {
        excludeId: excludeReservationId,
      });
    }
    return (await qb.getCount()) > 0;
  }

  // TotalAmount = sum of the Subtotal of every assigned room.
  async recalculateTotal(reservationId: number): Promise<number> {
    const rows = await this.reservationRooms.find({
      where: { ReservationID: reservationId },
    });
    const total = round2(rows.reduce((sum, r) => sum + r.Subtotal, 0));
    await this.reservations.update(
      { ReservationID: reservationId },
      {
        TotalAmount: total,
      },
    );
    return total;
  }

  private assertDateRange(checkIn: string, checkOut: string) {
    if (!(new Date(checkOut) > new Date(checkIn))) {
      throw new BadRequestException('CheckOutDate must be after CheckInDate');
    }
  }
}
