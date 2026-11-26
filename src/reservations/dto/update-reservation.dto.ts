import {
  IsDateString,
  IsIn,
  IsInt,
  Min,
  ValidateIf,
} from 'class-validator';
import { BOOKING_STATUSES } from '../../entities/reservation.entity.js';

// PATCH: send only the fields you want to change.
export class UpdateReservationDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  CheckInDate?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  CheckOutDate?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  NumberOfGuests?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(BOOKING_STATUSES)
  BookingStatus?: string;
}
