import { IsDateString, IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { BOOKING_STATUSES } from '../../entities/reservation.entity.js';

// PATCH: send only the fields you want to change.
export class UpdateReservationDto {
  @IsOptional()
  @IsDateString()
  CheckInDate?: string;

  @IsOptional()
  @IsDateString()
  CheckOutDate?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  NumberOfGuests?: number;

  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  BookingStatus?: string;
}
