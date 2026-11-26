import {
  IsDateString,
  IsIn,
  IsInt,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateReservationDto {
  // Staff only: book on behalf of a customer. Defaults to the requester.
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  UserID?: number;

  // Staff only: a walk-in guest can be booked straight in as Confirmed.
  @ValidateIf((_, value) => value !== undefined)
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
