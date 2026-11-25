import { IsDateString, IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { BOOKING_STATUSES } from '../../entities/reservation.entity.js';

// PUT: every editable field except Status must be sent.
export class ReplaceReservationDto {
  @IsDateString()
  CheckInDate: string;

  @IsDateString()
  CheckOutDate: string;

  @IsInt()
  @Min(1)
  NumberOfGuests: number;

  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  BookingStatus?: string;
}
