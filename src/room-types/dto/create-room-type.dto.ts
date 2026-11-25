import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateRoomTypeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  TypeName: string;

  @IsOptional()
  @IsString()
  Description?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  PricePerNight: number;

  @IsInt()
  @Min(1)
  Capacity: number;
}
