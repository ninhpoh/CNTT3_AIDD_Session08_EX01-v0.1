import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createBookingService, BookingError } from './bookingService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

/**
 * Create and configure the Express application.
 * @param {{ now?: () => Date }} [options]
 * @returns {import('express').Express}
 */
export function createApp(options = {}) {
  const app = express();
  const bookingService = createBookingService(options);

  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));

  // Handle malformed JSON request bodies cleanly
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Dữ liệu JSON không hợp lệ.' });
    }
    return next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: bookingService.getRooms() });
  });

  app.get('/api/bookings', (_req, res) => {
    res.json({ bookings: bookingService.getBookings() });
  });

  app.post('/api/bookings', (req, res, next) => {
    try {
      const result = bookingService.createBooking(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/bookings/:id/cancel', (req, res, next) => {
    try {
      const result = bookingService.cancelBooking(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof BookingError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error(err);
    return res.status(500).json({ error: 'Lỗi hệ thống, vui lòng thử lại.' });
  });

  return app;
}
