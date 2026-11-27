import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service.js';
import { Role } from '../auth/roles.js';

// Creates (or promotes) the first Admin from ADMIN_EMAIL / ADMIN_PASSWORD in .env,
// so there is always someone who can assign roles through the API.
@Injectable()
export class AdminSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminSeeder.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const email = this.config.get<string>('ADMIN_EMAIL')?.trim().toLowerCase();
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) return;

    if (password.length < 8) {
      this.logger.warn(
        'ADMIN_PASSWORD must be at least 8 characters; skipping.',
      );
      return;
    }

    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      if (existing.Role !== Role.Admin) {
        await this.usersService.updateRole(existing.UserID, Role.Admin);
        this.logger.log(`Promoted ${email} to Admin`);
      }
      return;
    }

    const hashed = await bcrypt.hash(password, 10);
    await this.usersService.create('Administrator', email, hashed, Role.Admin);
    this.logger.log(`Created Admin account ${email}`);
  }
}
