import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReservationRoom } from '../entities/reservation-room.entity.js';
import { Room } from '../entities/room.entity.js';
import type { AuthUser } from '../auth/roles.js';
import {
  LOCKED_STATUSES,
  ReservationsService,
  nightsBetween,
  round2,
} from './reservations.service.js';
import { CreateReservationRoomDto } from './dto/create-reservation-room.dto.js';

@Injectable()
export class ReservationRoomsService {
  constructor(
    @InjectRepository(ReservationRoom)
    private readonly reservationRooms: Repository<ReservationRoom>,
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    private readonly reservationsService: ReservationsService,
  ) {}

  // GET /reservations/:id/reservation-rooms
  async findByReservation(
    reservationId: number,
    user: AuthUser,
  ): Promise<ReservationRoom[]> {
    await this.reservationsService.findOneFor(reservationId, user);
    return this.reservationRooms.find({
      where: { ReservationID: reservationId },
      relations: { room: true },
    });
  }

  // POST /reservation-rooms
  async create(
    dto: CreateReservationRoomDto,
    user: AuthUser,
  ): Promise<ReservationRoom> {
    const reservation = await this.reservationsService.findOneFor(
      dto.ReservationID,
      user,
    );
    if (LOCKED_STATUSES.includes(reservation.BookingStatus)) {
      throw new ConflictException(
        `Rooms cannot be assigned to a ${reservation.BookingStatus.toLowerCase()} reservation`,
      );
    }

    const room = await this.rooms.findOne({
      where: { RoomID: dto.RoomID },
      relations: { roomType: true },
    });
    if (!room) throw new NotFoundException(`Room ${dto.RoomID} not found`);
    if (room.Status === 'Maintenance') {
      throw new ConflictException(`Room ${room.RoomNumber} is not available`);
    }

    const alreadyAssigned = await this.reservationRooms.count({
      where: { ReservationID: dto.ReservationID, RoomID: dto.RoomID },
    });
    if (alreadyAssigned > 0) {
      throw new ConflictException(
        'Room is already assigned to this reservation',
      );
    }

    if (
      await this.reservationsService.hasRoomConflict(
        dto.RoomID,
        reservation.CheckInDate,
        reservation.CheckOutDate,
      )
    ) {
      throw new ConflictException('Room is already booked for these dates');
    }

    const nights = nightsBetween(
      reservation.CheckInDate,
      reservation.CheckOutDate,
    );
    const nightlyRate = room.roomType!.PricePerNight;

    const assignment = await this.reservationRooms.save(
      this.reservationRooms.create({
        ReservationID: dto.ReservationID,
        RoomID: dto.RoomID,
        NightlyRate: nightlyRate,
        NumberOfNights: nights,
        Subtotal: round2(nightlyRate * nights),
      }),
    );

    await this.reservationsService.recalculateTotal(dto.ReservationID);
    return assignment;
  }
}
