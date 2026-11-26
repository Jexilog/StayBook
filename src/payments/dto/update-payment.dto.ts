import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PAYMENT_STATUSES } from '../../entities/payment.entity.js';

// Staff use this to verify (Paid), fail, or refund a payment.
export class UpdatePaymentDto {
  @IsIn(PAYMENT_STATUSES)
  PaymentStatus: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  TransactionReference?: string;
}
