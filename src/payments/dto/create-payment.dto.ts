import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PAYMENT_STATUSES } from '../../entities/payment.entity.js';

export class CreatePaymentDto {
  @IsInt()
  @Min(1)
  ReservationID: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  Amount: number;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  PaymentMethod: string;

  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  PaymentStatus?: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  TransactionReference?: string;
}
