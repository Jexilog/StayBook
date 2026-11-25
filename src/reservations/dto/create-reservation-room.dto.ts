import { IsInt, Min } from 'class-validator';

export class CreateReservationRoomDto {
  @IsInt()
  @Min(1)
  ReservationID: number;

  @IsInt()
  @Min(1)
  RoomID: number;
}
