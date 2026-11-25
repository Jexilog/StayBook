import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ROOM_STATUSES } from '../../entities/room.entity.js';

export class QueryRoomsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  roomTypeId?: number;

  @IsOptional()
  @IsIn(ROOM_STATUSES)
  status?: string;
}
