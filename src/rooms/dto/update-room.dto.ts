import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { ROOM_STATUSES } from '../../entities/room.entity.js';

export class UpdateRoomDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  RoomNumber?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  RoomTypeID?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  Floor?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(ROOM_STATUSES)
  Status?: string;
}
