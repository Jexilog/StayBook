import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from '../entities/room.entity.js';
import { RoomType } from '../entities/room-type.entity.js';
import { ReservationRoom } from '../entities/reservation-room.entity.js';
import { QueryRoomsDto } from './dto/query-rooms.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { CreateRoomDto } from './dto/create-room.dto.js';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    @InjectRepository(RoomType)
    private readonly roomTypes: Repository<RoomType>,
    @InjectRepository(ReservationRoom)
    private readonly reservationRooms: Repository<ReservationRoom>,
  ) {}

  findAll(query: QueryRoomsDto): Promise<Room[]> {
    const where: { RoomTypeID?: number; Status?: string } = {};
    if (query.roomTypeId !== undefined) where.RoomTypeID = query.roomTypeId;
    if (query.status !== undefined) where.Status = query.status;
    return this.rooms.find({ where, order: { RoomNumber: 'ASC' } });
  }

  async findOne(id: number): Promise<Room> {
    const room = await this.rooms.findOne({ where: { RoomID: id } });
    if (!room) throw new NotFoundException(`Room ${id} not found`);
    return room;
  }

  async create(dto: CreateRoomDto): Promise<Room> {
    const type = await this.roomTypes.findOne({
      where: { RoomTypeID: dto.RoomTypeID },
    });
    if (!type) throw new BadRequestException('RoomTypeID does not exist');

    const clash = await this.rooms.findOne({
      where: { RoomNumber: dto.RoomNumber },
    });
    if (clash) throw new ConflictException('Room number is already in use');

    return this.rooms.save(
      this.rooms.create({
        RoomNumber: dto.RoomNumber,
        RoomTypeID: dto.RoomTypeID,
        Floor: dto.Floor,
        Status: 'Available',
      }),
    );
  }

  async update(id: number, dto: UpdateRoomDto): Promise<Room> {
    const room = await this.findOne(id);

    if (dto.RoomTypeID !== undefined) {
      const type = await this.roomTypes.findOne({
        where: { RoomTypeID: dto.RoomTypeID },
      });
      if (!type) throw new BadRequestException('RoomTypeID does not exist');
      room.RoomTypeID = dto.RoomTypeID;
    }

    if (dto.RoomNumber !== undefined && dto.RoomNumber !== room.RoomNumber) {
      const clash = await this.rooms.findOne({
        where: { RoomNumber: dto.RoomNumber },
      });
      if (clash) throw new ConflictException('Room number is already in use');
      room.RoomNumber = dto.RoomNumber;
    }

    if (dto.Floor !== undefined) room.Floor = dto.Floor;
    if (dto.Status !== undefined) room.Status = dto.Status;

    return this.rooms.save(room);
  }

  async remove(id: number): Promise<void> {
    const room = await this.findOne(id);

    const assignments = await this.reservationRooms.count({
      where: { RoomID: id },
    });
    if (assignments > 0) {
      throw new ConflictException(
        'Room cannot be deleted because it is assigned to reservations',
      );
    }

    await this.rooms.remove(room);
  }
}
