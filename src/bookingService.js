const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

export const BOOKING_STATUS = {
  ACTIVE: 'Đang đặt',
  CANCELLED: 'Đã hủy',
};

const SAMPLE_ROOMS = [
  { id: 'room-a', name: 'Phòng A', capacity: 4 },
  { id: 'room-b', name: 'Phòng B', capacity: 8 },
  { id: 'room-c', name: 'Phòng C', capacity: 12 },
];

/**
 * Business validation or conflict error with HTTP status code.
 */
export class BookingError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   */
  constructor(statusCode, message) {
    super(message);
    this.name = 'BookingError';
    this.statusCode = statusCode;
  }
}

/**
 * Format a Date as YYYY-MM-DD in Vietnam time (UTC+7).
 * @param {Date} date
 * @returns {string}
 */
export function getVietnamDateString(date = new Date()) {
  const vnTime = new Date(date.getTime() + VIETNAM_OFFSET_MS);
  const year = vnTime.getUTCFullYear();
  const month = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnTime.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Validate YYYY-MM-DD as a real calendar date (no rollover like 2026-02-30).
 * @param {unknown} value
 * @returns {boolean}
 */
function isValidCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Parse HH:MM (00:00..23:59) into minutes since midnight, or null if invalid.
 * @param {unknown} value
 * @returns {number | null}
 */
function parseTimeMinutes(value) {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) {
    return null;
  }
  const [hours, minutes] = value.split(':').map(Number);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return hours * 60 + minutes;
}

/**
 * Create an in-memory room booking service with seed data.
 * @param {{ now?: () => Date }} [options]
 */
export function createBookingService(options = {}) {
  const now = options.now ?? (() => new Date());
  const today = getVietnamDateString(now());
  const roomsById = new Map(SAMPLE_ROOMS.map((r) => [r.id, r]));

  let nextId = 3;
  const bookings = [
    {
      id: 'bk-1',
      bookerName: 'Nguyễn Văn An',
      roomId: 'room-a',
      date: today,
      startTime: '09:00',
      endTime: '10:30',
      status: BOOKING_STATUS.ACTIVE,
      createdAt: now().toISOString(),
    },
    {
      id: 'bk-2',
      bookerName: 'Trần Thị Bình',
      roomId: 'room-b',
      date: today,
      startTime: '14:00',
      endTime: '15:30',
      status: BOOKING_STATUS.CANCELLED,
      createdAt: now().toISOString(),
    },
  ];

  function enrichBooking(booking) {
    const room = roomsById.get(booking.roomId);
    return {
      ...booking,
      roomName: room ? room.name : booking.roomId,
      roomCapacity: room ? room.capacity : null,
    };
  }

  function getRooms() {
    return SAMPLE_ROOMS.map((room) => ({ ...room }));
  }

  function getBookings() {
    return bookings.map(enrichBooking);
  }

  function createBooking(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new BookingError(400, 'Dữ liệu đặt phòng không hợp lệ.');
    }

    const { bookerName, roomId, date, startTime, endTime } = payload;

    if (typeof bookerName !== 'string' || bookerName.trim().length === 0) {
      throw new BookingError(400, 'Vui lòng nhập tên người đặt hợp lệ (không để trống hoặc chỉ có dấu cách).');
    }

    if (typeof roomId !== 'string' || !roomsById.has(roomId)) {
      throw new BookingError(400, 'Vui lòng chọn phòng họp hợp lệ.');
    }

    if (!isValidCalendarDate(date)) {
      throw new BookingError(400, 'Ngày đặt không hợp lệ (định dạng YYYY-MM-DD).');
    }

    const currentToday = getVietnamDateString(now());
    if (date < currentToday) {
      throw new BookingError(400, 'Không thể đặt phòng cho ngày trong quá khứ.');
    }

    const startMinutes = parseTimeMinutes(startTime);
    const endMinutes = parseTimeMinutes(endTime);
    if (startMinutes === null || endMinutes === null) {
      throw new BookingError(400, 'Giờ bắt đầu và giờ kết thúc phải đúng định dạng HH:MM.');
    }

    if (startMinutes >= endMinutes) {
      throw new BookingError(400, 'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.');
    }

    const hasConflict = bookings.some((existing) => {
      if (existing.status !== BOOKING_STATUS.ACTIVE) return false;
      if (existing.roomId !== roomId || existing.date !== date) return false;
      const existingStart = parseTimeMinutes(existing.startTime);
      const existingEnd = parseTimeMinutes(existing.endTime);
      return startMinutes < existingEnd && endMinutes > existingStart;
    });

    if (hasConflict) {
      throw new BookingError(409, 'Phòng đã có người đặt trong khung giờ này.');
    }

    const created = {
      id: `bk-${nextId++}`,
      bookerName: bookerName.trim(),
      roomId,
      date,
      startTime,
      endTime,
      status: BOOKING_STATUS.ACTIVE,
      createdAt: now().toISOString(),
    };

    bookings.push(created);
    return { booking: enrichBooking(created) };
  }

  function cancelBooking(id) {
    const target = bookings.find((b) => b.id === id);
    if (!target) {
      throw new BookingError(404, 'Không tìm thấy lịch đặt phòng.');
    }

    if (target.status === BOOKING_STATUS.CANCELLED) {
      throw new BookingError(409, 'Lịch đặt phòng này đã được hủy trước đó.');
    }

    target.status = BOOKING_STATUS.CANCELLED;
    return { booking: enrichBooking(target) };
  }

  return {
    getRooms,
    getBookings,
    createBooking,
    cancelBooking,
  };
}
