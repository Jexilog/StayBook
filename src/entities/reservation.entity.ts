import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity.js';
import { decimalTransformer } from '../common/decimal.transformer.js';

export const BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Cancelled',
  'Completed',
] as const;

@Entity('reservation')
export class Reservation {
  @PrimaryGeneratedColumn({ name: 'ReservationID' })
  ReservationID: number;

  @Column({ name: 'UserID', type: 'int' })
  UserID: number;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'UserID' })
  user?: User;

  @Column({
    name: 'BookingReference',
    type: 'varchar',
    length: 30,
    unique: true,
  })
  BookingReference: string;

  // DATE columns come back as 'YYYY-MM-DD' strings.
  @Column({ name: 'CheckInDate', type: 'date' })
  CheckInDate: string;

  @Column({ name: 'CheckOutDate', type: 'date' })
  CheckOutDate: string;

  @Column({ name: 'NumberOfGuests', type: 'int' })
  NumberOfGuests: number;

  // Sum of the Subtotal of every assigned room (kept up to date by the API).
  @Column({
    name: 'TotalAmount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  TotalAmount: number;

  @Column({
    name: 'BookingStatus',
    type: 'varchar',
    length: 20,
    default: 'Pending',
  })
  BookingStatus: string;

  @CreateDateColumn({ name: 'BookingDate' })
  BookingDate: Date;
}
