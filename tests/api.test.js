import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const FIXED_NOW = new Date('2026-12-16T05:00:00Z');
const TODAY = '2026-12-16';

describe('Booking API endpoints', () => {
  let server;
  let baseUrl;

  beforeEach(async () => {
    const app = createApp({ now: () => FIXED_NOW });
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/rooms returns 3 sample rooms', async () => {
    const res = await fetch(`${baseUrl}/api/rooms`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.rooms.length, 3);
    assert.equal(body.rooms[0].name, 'Phòng A');
  });

  it('GET /api/bookings returns initial seed bookings', async () => {
    const res = await fetch(`${baseUrl}/api/bookings`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.bookings.length, 2);
  });

  it('POST /api/bookings creates a booking and returns 201', async () => {
    const res = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookerName: 'Hoàng Văn Nam',
        roomId: 'room-c',
        date: TODAY,
        startTime: '15:00',
        endTime: '16:30',
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.booking.bookerName, 'Hoàng Văn Nam');
    assert.equal(body.booking.roomName, 'Phòng C');
    assert.equal(body.booking.status, 'Đang đặt');
  });

  it('POST /api/bookings returns 400 on validation errors and malformed JSON', async () => {
    const badValidation = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookerName: '   ',
        roomId: 'room-a',
        date: TODAY,
        startTime: '11:00',
        endTime: '10:00',
      }),
    });
    assert.equal(badValidation.status, 400);
    const badBody = await badValidation.json();
    assert.ok(typeof badBody.error === 'string' && badBody.error.length > 0);

    const malformedJson = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"bookerName": "Nam"',
    });
    assert.equal(malformedJson.status, 400);
    const malformedBody = await malformedJson.json();
    assert.equal(malformedBody.error, 'Dữ liệu JSON không hợp lệ.');
  });

  it('POST /api/bookings returns 409 when time slot overlaps', async () => {
    const res = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookerName: 'Người Trùng Lịch',
        roomId: 'room-a',
        date: TODAY,
        startTime: '09:30',
        endTime: '10:00',
      }),
    });

    assert.equal(res.status, 409);
    const body = await res.json();
    assert.ok(body.error.includes('trùng') || body.error.includes('đã có người đặt'));
  });

  it('PATCH /api/bookings/:id/cancel cancels active booking and blocks duplicate cancel or missing id', async () => {
    const okRes = await fetch(`${baseUrl}/api/bookings/bk-1/cancel`, {
      method: 'PATCH',
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.booking.status, 'Đã hủy');

    const dupRes = await fetch(`${baseUrl}/api/bookings/bk-1/cancel`, {
      method: 'PATCH',
    });
    assert.equal(dupRes.status, 409);

    const missingRes = await fetch(`${baseUrl}/api/bookings/bk-999/cancel`, {
      method: 'PATCH',
    });
    assert.equal(missingRes.status, 404);
  });
});
