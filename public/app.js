const roomsListEl = document.getElementById('rooms-list');
const roomSelectEl = document.getElementById('roomId');
const bookingFormEl = document.getElementById('booking-form');
const dateInputEl = document.getElementById('date');
const startTimeInputEl = document.getElementById('startTime');
const endTimeInputEl = document.getElementById('endTime');
const submitBtnEl = document.getElementById('submit-btn');
const formFeedbackEl = document.getElementById('form-feedback');
const listFeedbackEl = document.getElementById('list-feedback');
const bookingsListEl = document.getElementById('bookings-list');
const bookingsCountEl = document.getElementById('bookings-count');

function getLocalTodayString() {
  const now = new Date();
  const vnTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const year = vnTime.getUTCFullYear();
  const month = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnTime.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function showFeedback(el, message, type) {
  el.textContent = message;
  el.className = message ? `feedback ${type}` : 'feedback';
}

function renderRooms(rooms) {
  roomsListEl.innerHTML = '';
  roomSelectEl.innerHTML = '<option value="">-- Chọn phòng --</option>';

  for (const room of rooms) {
    const card = document.createElement('div');
    card.className = 'room-card';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'room-name';
    nameSpan.textContent = room.name;

    const capSpan = document.createElement('span');
    capSpan.className = 'room-capacity';
    capSpan.textContent = `${room.capacity} người`;

    card.append(nameSpan, capSpan);
    roomsListEl.appendChild(card);

    const option = document.createElement('option');
    option.value = room.id;
    option.textContent = `${room.name} (${room.capacity} người)`;
    roomSelectEl.appendChild(option);
  }
}

function renderBookings(bookings) {
  bookingsCountEl.textContent = `${bookings.length} lịch`;
  bookingsListEl.innerHTML = '';

  if (bookings.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Chưa có lịch đặt phòng nào.';
    bookingsListEl.appendChild(empty);
    return;
  }

  for (const booking of bookings) {
    const isCancelled = booking.status === 'Đã hủy';

    const item = document.createElement('article');
    item.className = isCancelled ? 'booking-item is-cancelled' : 'booking-item';

    const info = document.createElement('div');

    const top = document.createElement('div');
    top.className = 'booking-top';

    const booker = document.createElement('span');
    booker.className = 'booking-booker';
    booker.textContent = booking.bookerName;

    const badge = document.createElement('span');
    badge.className = isCancelled ? 'badge badge-cancelled' : 'badge badge-active';
    badge.textContent = booking.status;

    top.append(booker, badge);

    const meta = document.createElement('div');
    meta.className = 'booking-meta';
    meta.textContent = `${booking.roomName} • ${booking.date} • ${booking.startTime} - ${booking.endTime}`;

    info.append(top, meta);
    item.appendChild(info);

    if (!isCancelled) {
      const actions = document.createElement('div');
      actions.className = 'booking-actions';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-danger';
      cancelBtn.textContent = 'Hủy lịch';
      cancelBtn.addEventListener('click', () => handleCancel(booking.id, cancelBtn));

      actions.appendChild(cancelBtn);
      item.appendChild(actions);
    }

    bookingsListEl.appendChild(item);
  }
}

async function fetchRooms() {
  const res = await fetch('/api/rooms');
  if (!res.ok) throw new Error('Không tải được danh sách phòng.');
  const data = await res.json();
  renderRooms(data.rooms);
}

async function fetchBookings() {
  const res = await fetch('/api/bookings');
  if (!res.ok) throw new Error('Không tải được danh sách đặt phòng.');
  const data = await res.json();
  renderBookings(data.bookings);
}

async function handleCancel(bookingId, buttonEl) {
  showFeedback(listFeedbackEl, '', '');
  buttonEl.disabled = true;
  buttonEl.textContent = 'Đang hủy...';

  try {
    const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'PATCH',
    });
    const data = await res.json();
    if (!res.ok) {
      showFeedback(listFeedbackEl, data.error || 'Không thể hủy lịch.', 'error');
      buttonEl.disabled = false;
      buttonEl.textContent = 'Hủy lịch';
      return;
    }
    showFeedback(listFeedbackEl, 'Đã chuyển trạng thái lịch sang "Đã hủy".', 'success');
    await fetchBookings();
  } catch {
    showFeedback(listFeedbackEl, 'Lỗi kết nối khi hủy lịch.', 'error');
    buttonEl.disabled = false;
    buttonEl.textContent = 'Hủy lịch';
  }
}

bookingFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  showFeedback(formFeedbackEl, '', '');

  const payload = {
    bookerName: bookingFormEl.bookerName.value,
    roomId: bookingFormEl.roomId.value,
    date: bookingFormEl.date.value,
    startTime: bookingFormEl.startTime.value,
    endTime: bookingFormEl.endTime.value,
  };

  submitBtnEl.disabled = true;
  submitBtnEl.textContent = 'Đang xử lý...';

  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showFeedback(formFeedbackEl, data.error || 'Đặt phòng thất bại.', 'error');
      return;
    }

    showFeedback(formFeedbackEl, 'Đặt phòng thành công!', 'success');
    bookingFormEl.bookerName.value = '';
    await fetchBookings();
  } catch {
    showFeedback(formFeedbackEl, 'Lỗi kết nối đến server.', 'error');
  } finally {
    submitBtnEl.disabled = false;
    submitBtnEl.textContent = 'Đặt phòng';
  }
});

async function init() {
  const today = getLocalTodayString();
  dateInputEl.value = today;
  dateInputEl.min = today;
  startTimeInputEl.value = '16:00';
  endTimeInputEl.value = '17:00';

  try {
    await Promise.all([fetchRooms(), fetchBookings()]);
  } catch (err) {
    showFeedback(listFeedbackEl, err.message || 'Không thể tải dữ liệu.', 'error');
  }
}

init();
