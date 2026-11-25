import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('user')
export class User {
  @PrimaryGeneratedColumn({ name: 'UserID' })
  UserID: number;

  @Column({ name: 'FullName', length: 150 })
  FullName: string;

  @Column({ name: 'Email', unique: true, length: 150 })
  Email: string;

  @Column({ name: 'Password', length: 255 })
  Password: string;

  @Column({ name: 'PhoneNo', type: 'varchar', length: 20, nullable: true })
  PhoneNo: string | null;

  @Column({ name: 'Role', default: 'Customer', length: 50 })
  Role: string;

  @CreateDateColumn({ name: 'CreatedAt' })
  CreatedAt: Date;
}
