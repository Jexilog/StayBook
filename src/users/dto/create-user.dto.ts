import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ALL_ROLES } from '../../auth/roles.js';

// Staff use this to create a Customer account (e.g. a walk-in guest).
// Only admins may create Staff or Admin accounts.
export class CreateUserDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  fullName: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(150)
  email: string;

  @IsString()
  @Matches(/\S/, { message: 'password cannot be blank' })
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNo?: string;

  // Defaults to Customer.
  @IsOptional()
  @IsIn(ALL_ROLES)
  role?: string;
}
