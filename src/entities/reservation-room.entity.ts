import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Reservation } from './reservation.entity.js';
import { Room } from './room.entity.js';
import { decimalTransformer } from '../common/decimal.transformer.js';

@Entity('reservationroom')
@Unique(['ReservationID', 'RoomID'])
export class ReservationRoom {
  @PrimaryGeneratedColumn({ name: 'ReservationRoomID' })
  ReservationRoomID: number;

  @Column({ name: 'ReservationID', type: 'int' })
  ReservationID: number;

  @ManyToOne(() => Reservation, { nullable: false })
  @JoinColumn({ name: 'ReservationID' })
  reservation?: Reservation;

  @Column({ name: 'RoomID', type: 'int' })
  RoomID: number;

  @ManyToOne(() => Room, { nullable: false })
  @JoinColumn({ name: 'RoomID' })
  room?: Room;

  // Room type price copied at the time the room is assigned.
  @Column({
    name: 'NightlyRate',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  NightlyRate: number;

  @Column({ name: 'NumberOfNights', type: 'int' })
  NumberOfNights: number;

  // NightlyRate x NumberOfNights
  @Column({
    name: 'Subtotal',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  Subtotal: number;
}
