import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoomType } from '../entities/room-type.entity.js';
import { CreateRoomTypeDto } from './dto/create-room-type.dto.js';

@Injectable()
export class RoomTypesService {
  constructor(
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
  ) {}

  findAll(): Promise<RoomType[]> {
    return this.roomTypeRepository.find();
  }

  async create(dto: CreateRoomTypeDto): Promise<RoomType> {
    const existing = await this.roomTypeRepository.findOne({
      where: { TypeName: dto.TypeName },
    });
    if (existing) {
      throw new ConflictException('A room type with this name already exists');
    }

    const roomType = this.roomTypeRepository.create({
      TypeName: dto.TypeName,
      Description: dto.Description ?? null,
      PricePerNight: dto.PricePerNight,
      Capacity: dto.Capacity,
    });
    return this.roomTypeRepository.save(roomType);
  }
}
