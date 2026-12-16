import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createBookingService, BookingError } from '../src/bookingService.js';

// Fixed reference instant: 2026-12-16T05:00:00Z = 2026-12-16 12:00 UTC+7
const FIXED_NOW = new Date('2026-12-16T05:00:00Z');
const TODAY = '2026-12-16';
const TOMORROW = '2026-12-17';
const YESTERDAY = '2026-12-15';

describe('bookingService', () => {
  it('returns the 3 sample rooms with expected capacities', () => {
    const service = createBookingService({ now: () => FIXED_NOW });
    const rooms = service.getRooms();

    assert.equal(rooms.length, 3);
    assert.deepEqual(rooms, [
      { id: 'room-a', name: 'Phòng A', capacity: 4 },
      { id: 'room-b', name: 'Phòng B', capacity: 8 },
      { id: 'room-c', name: 'Phòng C', capacity: 12 },
    ]);
  });

  it('seeds 2 sample bookings for today in UTC+7 (1 active, 1 cancelled)', () => {
    const service = createBookingService({ now: () => FIXED_NOW });
    const bookings = service.getBookings();

    assert.equal(bookings.length, 2);
    assert.equal(bookings[0].id, 'bk-1');
    assert.equal(bookings[0].date, TODAY);
    assert.equal(bookings[0].status, 'Đang đặt');
    assert.equal(bookings[0].roomName, 'Phòng A');

    assert.equal(bookings[1].id, 'bk-2');
    assert.equal(bookings[1].date, TODAY);
    assert.equal(bookings[1].status, 'Đã hủy');
    assert.equal(bookings[1].roomName, 'Phòng B');
  });

  it('uses UTC+7 timezone when determining today (late UTC night is next day in Vietnam)', () => {
    // 2026-12-16T20:00:00Z = 2026-12-17 03:00 in UTC+7
    const lateUtcNow = new Date('2026-12-16T20:00:00Z');
    const service = createBookingService({ now: () => lateUtcNow });

    assert.throws(
      () =>
        service.createBooking({
          bookerName: 'Lê Văn C',
          roomId: 'room-c',
          date: '2026-12-16',
          startTime: '10:00',
          endTime: '11:00',
        }),
      (err) => err instanceof BookingError && err.statusCode === 400
    );

    const { booking } = service.createBooking({
      bookerName: 'Lê Văn C',
      roomId: 'room-c',
      date: '2026-12-17',
      startTime: '10:00',
      endTime: '11:00',
    });
    assert.equal(booking.date, '2026-12-17');
  });

  it('creates a valid booking, trims bookerName, and allows any slot on today', () => {
    const service = createBookingService({ now: () => FIXED_NOW });
    const { booking } = service.createBooking({
      bookerName: '  Phạm Minh Đức  ',
      roomId: 'room-c',
      date: TODAY,
      startTime: '07:00',
      endTime: '08:30',
    });

    assert.equal(booking.bookerName, 'Phạm Minh Đức');
    assert.equal(booking.roomId, 'room-c');
    assert.equal(booking.roomName, 'Phòng C');
    assert.equal(booking.status, 'Đang đặt');
    assert.equal(service.getBookings().length, 3);
  });

  it('rejects missing required fields, whitespace-only name, and invalid roomId', () => {
    const service = createBookingService({ now: () => FIXED_NOW });

    assert.throws(
      () => service.createBooking({}),
      (err) => err instanceof BookingError && err.statusCode === 400
    );

    assert.throws(
      () =>
        service.createBooking({
          bookerName: '   ',
          roomId: 'room-a',
          date: TOMORROW,
          startTime: '10:00',
          endTime: '11:00',
        }),
      (err) => err instanceof BookingError && err.statusCode === 400
    );

    assert.throws(
      () =>
        service.createBooking({
          bookerName: 'Minh',
          roomId: 'room-z',
          date: TOMORROW,
          startTime: '10:00',
          endTime: '11:00',
        }),
      (err) => err instanceof BookingError && err.statusCode === 400
    );
  });

  it('rejects past dates and impossible calendar dates like 2026-02-30', () => {
    const service = createBookingService({ now: () => FIXED_NOW });

    assert.throws(
      () =>
        service.createBooking({
          bookerName: 'Minh',
          roomId: 'room-a',
          date: YESTERDAY,
          startTime: '10:00',
          endTime: '11:00',
        }),
      (err) => err instanceof BookingError && err.statusCode === 400
    );

    assert.throws(
      () =>
        service.createBooking({
          bookerName: 'Minh',
          roomId: 'room-a',
          date: '2026-02-30',
          startTime: '10:00',
          endTime: '11:00',
        }),
      (err) => err instanceof BookingError && err.statusCode === 400
    );
  });

  it('rejects startTime >= endTime and invalid time formats', () => {
    const service = createBookingService({ now: () => FIXED_NOW });

    for (const [startTime, endTime] of [
      ['10:00', '10:00'],
      ['11:00', '10:00'],
      ['25:00', '26:00'],
      ['09:60', '10:00'],
    ]) {
      assert.throws(
        () =>
          service.createBooking({
            bookerName: 'Minh',
            roomId: 'room-c',
            date: TOMORROW,
            startTime,
            endTime,
          }),
        (err) => err instanceof BookingError && err.statusCode === 400
      );
    }
  });

  it('blocks overlapping bookings in the same room, but allows adjacent slots and other rooms', () => {
    const service = createBookingService({ now: () => FIXED_NOW });
    // Seed bk-1 is room-a on TODAY 09:00-10:30 (Đang đặt)

    // Overlapping
    assert.throws(
      () =>
        service.createBooking({
          bookerName: 'Trùng Lịch',
          roomId: 'room-a',
          date: TODAY,
          startTime: '10:00',
          endTime: '11:00',
        }),
      (err) => err instanceof BookingError && err.statusCode === 409
    );

    // Adjacent after (10:30-11:30)
    const after = service.createBooking({
      bookerName: 'Liền Sau',
      roomId: 'room-a',
      date: TODAY,
      startTime: '10:30',
      endTime: '11:30',
    });
    assert.equal(after.booking.status, 'Đang đặt');

    // Adjacent before (08:00-09:00)
    const before = service.createBooking({
      bookerName: 'Liền Trước',
      roomId: 'room-a',
      date: TODAY,
      startTime: '08:00',
      endTime: '09:00',
    });
    assert.equal(before.booking.status, 'Đang đặt');

    // Same slot in different room (room-b)
    const otherRoom = service.createBooking({
      bookerName: 'Phòng Khác',
      roomId: 'room-b',
      date: TODAY,
      startTime: '09:00',
      endTime: '10:30',
    });
    assert.equal(otherRoom.booking.status, 'Đang đặt');
  });

  it('allows booking over a cancelled slot and handles cancel rules properly', () => {
    const service = createBookingService({ now: () => FIXED_NOW });
    // Seed bk-2 is room-b on TODAY 14:00-15:30 (Đã hủy)

    const rebook = service.createBooking({
      bookerName: 'Đặt Lại',
      roomId: 'room-b',
      date: TODAY,
      startTime: '14:00',
      endTime: '15:30',
    });
    assert.equal(rebook.booking.status, 'Đang đặt');

    // Cancel bk-1
    const { booking: cancelled } = service.cancelBooking('bk-1');
    assert.equal(cancelled.status, 'Đã hủy');
    assert.ok(service.getBookings().some((b) => b.id === 'bk-1' && b.status === 'Đã hủy'));

    // Cannot cancel already cancelled booking
    assert.throws(
      () => service.cancelBooking('bk-1'),
      (err) => err instanceof BookingError && err.statusCode === 409
    );

    // Non-existent booking returns 404
    assert.throws(
      () => service.cancelBooking('bk-999'),
      (err) => err instanceof BookingError && err.statusCode === 404
    );
  });
});
