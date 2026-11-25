import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

    async findByEmail(Email: string): Promise<User | null> {
    return this.userRepository.findOne({
        where: { Email },
    });
    }

    async findById(UserID: number): Promise<User | null> {
    return this.userRepository.findOne({
        where: { UserID },
    });
    }

    async create(FullName: string, Email: string, hashedPassword: string) {
    const user = this.userRepository.create({
        FullName,
        Email,
        Password: hashedPassword,
    });

    return this.userRepository.save(user);
    }

}