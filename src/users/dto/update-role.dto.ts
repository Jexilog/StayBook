import { IsIn } from 'class-validator';
import { ALL_ROLES } from '../../auth/roles.js';

export class UpdateRoleDto {
  @IsIn(ALL_ROLES)
  role: string;
}
