import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { RoomType } from './room-type.entity.js';

export const ROOM_STATUSES = ['Available', 'Occupied', 'Maintenance'] as const;

@Entity('room')
export class Room {
  @PrimaryGeneratedColumn({ name: 'RoomID' })
  RoomID: number;

  @Column({ name: 'RoomNumber', type: 'varchar', length: 20, unique: true })
  RoomNumber: string;

  @Column({ name: 'RoomTypeID', type: 'int' })
  RoomTypeID: number;

  @ManyToOne(() => RoomType, { nullable: false })
  @JoinColumn({ name: 'RoomTypeID' })
  roomType?: RoomType;

  @Column({ name: 'Floor', type: 'int' })
  Floor: number;

  @Column({ name: 'Status', type: 'varchar', length: 20, default: 'Available' })
  Status: string;
}
