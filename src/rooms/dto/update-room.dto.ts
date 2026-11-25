import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ROOM_STATUSES } from '../../entities/room.entity.js';

export class UpdateRoomDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  RoomNumber?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  RoomTypeID?: number;

  @IsOptional()
  @IsInt()
  Floor?: number;

  @IsOptional()
  @IsIn(ROOM_STATUSES)
  Status?: string;
}
