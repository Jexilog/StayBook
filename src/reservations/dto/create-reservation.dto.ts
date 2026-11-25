import { IsDateString, IsInt, IsOptional, Min } from 'class-validator';

export class CreateReservationDto {
  // Staff only: book on behalf of a customer. Defaults to the requester.
  @IsOptional()
  @IsInt()
  @Min(1)
  UserID?: number;

  @IsDateString()
  CheckInDate: string;

  @IsDateString()
  CheckOutDate: string;

  @IsInt()
  @Min(1)
  NumberOfGuests: number;
}
