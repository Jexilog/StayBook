import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity.js';
import * as bcrypt from 'bcrypt';
import { Role } from '../auth/roles.js';
import { CreateUserDto } from './dto/create-user.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  findAll(role?: string): Promise<User[]> {
    return this.userRepository.find({
      where: role ? { Role: role } : {},
      order: { UserID: 'ASC' },
    });
  }

  async findByEmail(Email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { Email } });
  }

  async findById(UserID: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { UserID } });
  }

  async create(
    FullName: string,
    Email: string,
    hashedPassword: string,
    role: string = Role.Customer,
    PhoneNo: string | null = null,
  ) {
    const user = this.userRepository.create({
      FullName,
      Email,
      Password: hashedPassword,
      Role: role,
      PhoneNo,
    });

    return this.userRepository.save(user);
  }

  async updateRole(UserID: number, role: string): Promise<User> {
    const user = await this.findById(UserID);
    if (!user) throw new NotFoundException(`No user exists with ID ${UserID}`);

    user.Role = role;
    return this.userRepository.save(user);
  }

  // Admin-created account with a chosen role.
  async createByAdmin(dto: CreateUserDto): Promise<User> {
    if (await this.findByEmail(dto.email)) {
      throw new ConflictException('Email is already registered');
    }

    const hashed = await bcrypt.hash(dto.password, 10);
    try {
      return await this.create(
        dto.fullName,
        dto.email,
        hashed,
        dto.role ?? Role.Customer,
        dto.phoneNo ?? null,
      );
    } catch (err: any) {
      if (
        err?.code === 'ER_DUP_ENTRY' ||
        err?.driverError?.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('Email is already registered');
      }
      throw err;
    }
  }
}
