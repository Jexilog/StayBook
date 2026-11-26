import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateRoomDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  RoomNumber: string;

  @IsInt()
  @Min(1)
  RoomTypeID: number;

  @IsInt()
  Floor: number;
}
