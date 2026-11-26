import { IsDateString, IsIn, IsInt, IsOptional, Min } from 'class-validator';

export class CreateReservationDto {
  // Staff only: book on behalf of a customer. Defaults to the requester.
  @IsOptional()
  @IsInt()
  @Min(1)
  UserID?: number;

  // Staff only: a walk-in guest can be booked straight in as Confirmed.
  @IsOptional()
  @IsIn(['Pending', 'Confirmed'])
  BookingStatus?: string;

  @IsDateString()
  CheckInDate: string;

  @IsDateString()
  CheckOutDate: string;

  @IsInt()
  @Min(1)
  NumberOfGuests: number;
}
