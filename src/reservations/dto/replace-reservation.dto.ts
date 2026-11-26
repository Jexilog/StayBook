import {
  IsDateString,
  IsIn,
  IsInt,
  Min,
  ValidateIf,
} from 'class-validator';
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

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(BOOKING_STATUSES)
  BookingStatus?: string;
}
