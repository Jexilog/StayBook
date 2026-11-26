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
import { Role } from '../roles.js';

export class RegisterDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty()
  @IsString()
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

  // Defaults to Customer. Admin accounts cannot be self-registered.
  @IsOptional()
  @IsIn([Role.Customer, Role.Staff])
  role?: string;

  // Required when role is Staff: must match STAFF_REGISTRATION_CODE in .env
  @IsOptional()
  @IsString()
  @MaxLength(100)
  staffCode?: string;
}
