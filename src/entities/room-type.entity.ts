import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { decimalTransformer } from '../common/decimal.transformer.js';

@Entity('roomtype')
export class RoomType {
  @PrimaryGeneratedColumn({ name: 'RoomTypeID' })
  RoomTypeID: number;

  @Column({ name: 'TypeName', length: 100 })
  TypeName: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  Description: string | null;

  @Column({
    name: 'PricePerNight',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  PricePerNight: number;

  @Column({ name: 'Capacity', type: 'int' })
  Capacity: number;
}
