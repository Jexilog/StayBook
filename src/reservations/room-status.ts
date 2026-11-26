import { In, Repository } from 'typeorm';
import { ReservationRoom } from '../entities/reservation-room.entity.js';
import { Room } from '../entities/room.entity.js';

// Paid booking: its Available rooms become Occupied.
export async function occupyRooms(
  reservationRooms: Repository<ReservationRoom>,
  rooms: Repository<Room>,
  reservationId: number,
): Promise<void> {
  const assigned = await reservationRooms.find({
    where: { ReservationID: reservationId },
  });
  if (assigned.length === 0) return;

  await rooms.update(
    { RoomID: In(assigned.map((a) => a.RoomID)), Status: 'Available' },
    { Status: 'Occupied' },
  );
}

// Booking no longer holds its rooms: free them, unless another Confirmed
// reservation uses the same room. Maintenance rooms are left alone.
export async function releaseRooms(
  reservationRooms: Repository<ReservationRoom>,
  rooms: Repository<Room>,
  reservationId: number,
): Promise<void> {
  const assigned = await reservationRooms.find({
    where: { ReservationID: reservationId },
  });

  for (const { RoomID } of assigned) {
    const holders = await reservationRooms.find({
      where: { RoomID, reservation: { BookingStatus: 'Confirmed' } },
    });
    if (holders.some((h) => h.ReservationID !== reservationId)) continue;

    await rooms.update(
      { RoomID, Status: 'Occupied' },
      { Status: 'Available' },
    );
  }
}
