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

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  PaymentMethod: string;

  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  PaymentStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  TransactionReference?: string;
}
