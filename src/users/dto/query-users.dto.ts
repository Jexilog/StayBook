import { IsIn, IsOptional } from 'class-validator';
import { ALL_ROLES } from '../../auth/roles.js';

export class QueryUsersDto {
  @IsOptional()
  @IsIn(ALL_ROLES)
  role?: string;
}
