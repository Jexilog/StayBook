import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Reservation } from './reservation.entity.js';
import { decimalTransformer } from '../common/decimal.transformer.js';

export const PAYMENT_STATUSES = [
  'Pending',
  'Paid',
  'Failed',
  'Refunded',
] as const;

@Entity('payment')
export class Payment {
  @PrimaryGeneratedColumn({ name: 'PaymentID' })
  PaymentID: number;

  @Column({ name: 'ReservationID', type: 'int' })
  ReservationID: number;

  @ManyToOne(() => Reservation, { nullable: false })
  @JoinColumn({ name: 'ReservationID' })
  reservation?: Reservation;

  @Column({
    name: 'Amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  Amount: number;

  @Column({ name: 'PaymentMethod', type: 'varchar', length: 50 })
  PaymentMethod: string;

  @Column({
    name: 'PaymentStatus',
    type: 'varchar',
    length: 20,
    default: 'Paid',
  })
  PaymentStatus: string;

  @Column({
    name: 'TransactionReference',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  TransactionReference: string | null;

  @CreateDateColumn({ name: 'PaymentDate' })
  PaymentDate: Date;
}
