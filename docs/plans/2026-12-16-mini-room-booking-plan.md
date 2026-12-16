# Mini Room Booking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or superpowers:subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng ứng dụng đặt phòng họp Mini Room Booking (v0.1) hoàn chỉnh theo spec, có test tự động, giao diện tiếng Việt responsive, chạy qua `npm start` và sẵn sàng triển khai lên Render Free.

**Architecture:** Một tiến trình Node.js + Express duy nhất phục vụ API JSON tại `/api/*` và các tệp giao diện tĩnh (`HTML/CSS/JS` thuần) tại `public/`. Logic nghiệp vụ và lưu trữ in-memory được tách vào `src/bookingService.js` để kiểm thử độc lập với HTTP layer (`src/app.js`) bằng Node.js built-in test runner (`node --test`).

**Tech Stack:** Node.js (v22+), Express, HTML/CSS/Vanilla JS, `node:test` + `node:assert/strict`, Render Free.

**Spec:** `docs/specs/2026-12-16-mini-room-booking-spec.md`

## Global Constraints
- Không dùng database, đăng nhập, thanh toán hay tính năng ngoài spec.
- Giao diện 100% tiếng Việt, responsive trên desktop và mobile (`>= 375px`).
- Test tự động dùng Node.js built-in test runner (`node --test`), không dùng framework test ngoài.
- Cổng HTTP lấy từ `process.env.PORT` (mặc định `3000`), chạy bằng `npm run build` rồi `npm start`.
- Không đưa secrets vào repo; không sửa/xóa tài liệu đề bài ở thư mục cha.
- Sau mỗi task: báo cáo kết quả test, hướng dẫn người dùng kiểm tra thủ công, cập nhật `release-log.md` và chờ xác nhận trước khi `git commit`.

## Review Focus
1. **Ngày không hợp lệ trên lịch (ví dụ `2026-02-30` hoặc `2026-13-01`):** Phải bị từ chối với lỗi `400` thay vì tự cuộn sang tháng sau như `new Date()` mặc định. -> Gắn test vào **Task 2**.
2. **Độ trễ / lệch múi giờ UTC trên server Render Free:** Server chạy UTC nhưng kiểm tra "ngày hôm nay" phải theo `UTC+7` (`Asia/Ho_Chi_Minh`) để không chặn nhầm ngày hôm nay vào buổi sáng sớm ở Việt Nam. -> Gắn test vào **Task 2**.
3. **Body JSON lỗi cú pháp hoặc sai kiểu dữ liệu (ví dụ gửi array/null/number thay vì string):** `POST /api/bookings` phải trả `400` kèm thông báo tiếng Việt, không làm crash server (`500`). -> Gắn test vào **Task 3**.
4. **Chuỗi XSS trong `bookerName` (ví dụ `<script>alert(1)</script>`):** Giao diện phải render bằng `textContent` (không dùng `innerHTML` chèn trực tiếp dữ liệu người dùng) để tránh thực thi script. -> Gắn kiểm tra vào **Task 4**.
5. **Double-submit khi mạng chậm (bấm nút "Đặt phòng" hoặc "Hủy lịch" nhiều lần liên tiếp):** Nút phải tạm khóa (`disabled`) trong lúc đang gửi request để tránh gửi trùng request. -> Gắn kiểm tra vào **Task 4**.

---

### Task 1: Khởi tạo cấu trúc Node.js, cấu hình npm & Health endpoint

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `src/app.js`
- Create: `src/server.js`
- Test: `tests/health.test.js`

**Interfaces:**
- Consumes: `process.env.PORT`
- Produces: `createApp()` in `src/app.js` returning Express `app` with `GET /api/health` -> `200 { status: "ok" }`.

- [ ] **Step 1: Tạo `package.json`, `.gitignore` và cài đặt `express`**
  - `package.json` khai báo `"type": "module"`, scripts: `"start": "node src/server.js"`, `"build": "node -e \"console.log('Build complete: static assets ready')\""`, `"test": "node --test tests/*.test.js"`.
  - `.gitignore` bỏ qua `node_modules/`, `.env`, `.superpowers/`.
- [ ] **Step 2: Viết failing test `tests/health.test.js`**
  - Test `GET /api/health` trả về HTTP `200` và JSON `{ status: 'ok' }`.
- [ ] **Step 3: Chạy `npm test` để xác nhận FAIL (RED)**
  - Expected: FAIL vì `src/app.js` chưa tồn tại.
- [ ] **Step 4: Implement `createApp()` trong `src/app.js` và entry point `src/server.js`**
  - `src/app.js` khởi tạo Express app và route `GET /api/health`.
  - `src/server.js` lắng nghe trên `process.env.PORT || 3000`.
- [ ] **Step 5: Chạy `npm test` để xác nhận PASS (GREEN), báo cáo & chờ xác nhận commit**

---

### Task 2: Logic nghiệp vụ & In-memory Store (`bookingService`)

**Files:**
- Create: `src/bookingService.js`
- Test: `tests/bookingService.test.js`

**Interfaces:**
- Consumes: Múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`) cho ngày hiện tại (hỗ trợ truyền `now` để test xác định).
- Produces: `createBookingService(options?)` trả về object gồm:
  - `getRooms()` -> `Array<{ id, name, capacity }>`
  - `getBookings()` -> `Array<BookingWithRoom>`
  - `createBooking({ bookerName, roomId, date, startTime, endTime })` -> `{ booking }` hoặc throw `BookingError(statusCode, message)`
  - `cancelBooking(id)` -> `{ booking }` hoặc throw `BookingError(statusCode, message)`
  - `BookingError` class với `.statusCode` và `.message`.

- [ ] **Step 1: Viết failing unit tests trong `tests/bookingService.test.js`**
  - Kiểm tra `getRooms()` trả đúng 3 phòng (`Phòng A` 4, `Phòng B` 8, `Phòng C` 12).
  - Kiểm tra dữ liệu mẫu ban đầu: 2 bản ghi cho ngày hôm nay theo `UTC+7` (`bk-1` `Đang đặt`, `bk-2` `Đã hủy`).
  - Kiểm tra validation: thiếu trường bắt buộc, `bookerName` chỉ có dấu cách, `roomId` không hợp lệ, ngày sai định dạng / ngày không tồn tại (`2026-02-30`), ngày quá khứ (theo `UTC+7`), ngày hôm nay hợp lệ, `startTime >= endTime`, giờ sai định dạng.
  - Kiểm tra trùng lịch: chặn giao nhau cùng phòng cùng ngày với lịch `Đang đặt`; cho phép hai lịch liền kề (`09:00-10:30` và `10:30-11:30`); cho phép đặt trùng khung giờ của lịch `Đã hủy`; cho phép cùng giờ khác phòng.
  - Kiểm tra hủy lịch: chuyển sang `Đã hủy` không xóa bản ghi; hủy lịch không tồn tại (`404`); hủy lại lịch đã hủy (`409`).
- [ ] **Step 2: Chạy `node --test tests/bookingService.test.js` để xác nhận FAIL (RED)**
- [ ] **Step 3: Implement `src/bookingService.js`**
  - Viết hàm helper kiểm tra ngày lịch hợp lệ (`YYYY-MM-DD`), lấy ngày hiện tại theo `UTC+7`, chuẩn hóa giờ `HH:MM`, kiểm tra trùng khoảng `[start, end)`.
- [ ] **Step 4: Chạy `npm test` để xác nhận toàn bộ test PASS (GREEN), báo cáo & chờ xác nhận commit**

---

### Task 3: Tích hợp API Endpoints vào Express (`src/app.js`)

**Files:**
- Modify: `src/app.js`
- Test: `tests/api.test.js`

**Interfaces:**
- Consumes: `createBookingService`, `BookingError` từ `src/bookingService.js`.
- Produces:
  - `GET /api/rooms` -> `200 { rooms }`
  - `GET /api/bookings` -> `200 { bookings }`
  - `POST /api/bookings` -> `201 { booking }` | `400/409 { error }`
  - `PATCH /api/bookings/:id/cancel` -> `200 { booking }` | `404/409 { error }`
  - Middleware bắt lỗi JSON malformed -> `400 { error: 'Dữ liệu JSON không hợp lệ.' }`.

- [ ] **Step 1: Viết failing API integration tests trong `tests/api.test.js`**
  - Khởi động server tạm trên port `0` trong `before()` và đóng trong `after()`.
  - Test đầy đủ các endpoint: `GET /api/rooms`, `GET /api/bookings`, `POST /api/bookings` (hợp lệ `201`, dữ liệu sai `400`, trùng lịch `409`, JSON lỗi cú pháp `400`), `PATCH /api/bookings/:id/cancel` (`200`, hủy lại `409`, không tồn tại `404`).
- [ ] **Step 2: Chạy `node --test tests/api.test.js` để xác nhận FAIL (RED)**
- [ ] **Step 3: Cập nhật `src/app.js` gắn `express.json()`, error handler JSON, và các route `/api/rooms`, `/api/bookings`**
- [ ] **Step 4: Chạy `npm test` để xác nhận toàn bộ test PASS (GREEN), báo cáo & chờ xác nhận commit**

---

### Task 4: Giao diện người dùng tiếng Việt Responsive (`public/`)

**Files:**
- Create: `public/index.html`
- Create: `public/styles.css`
- Create: `public/app.js`
- Modify: `src/app.js` (serve static files từ `public/`)
- Test: `tests/static.test.js`

**Interfaces:**
- Consumes: `GET /api/rooms`, `GET /api/bookings`, `POST /api/bookings`, `PATCH /api/bookings/:id/cancel`.
- Produces: Trang web tiếng Việt tại `GET /` với danh sách 3 phòng, form đặt phòng, danh sách đặt phòng kèm nút hủy lịch, ghi chú giới hạn dữ liệu RAM, responsive desktop & mobile (`>= 375px`), dùng `textContent` chống XSS và khóa nút khi đang submit.

- [ ] **Step 1: Viết failing test `tests/static.test.js`**
  - Test `GET /` trả về `200`, `content-type` `text/html`, chứa tiêu đề `Mini Room Booking` và các tệp `/styles.css`, `/app.js` trả về `200`.
- [ ] **Step 2: Chạy `node --test tests/static.test.js` để xác nhận FAIL (RED)**
- [ ] **Step 3: Tạo `public/index.html`, `public/styles.css`, `public/app.js` và bật `express.static` trong `src/app.js`**
  - Giao diện sạch, rõ ràng, responsive mobile-first, hiển thị lỗi tiếng Việt từ API, render danh sách an toàn bằng `textContent`, disable nút khi đang gửi request.
- [ ] **Step 4: Chạy `npm test` để xác nhận PASS (GREEN), hướng dẫn kiểm tra giao diện desktop & mobile, báo cáo & chờ xác nhận commit**

---

### Task 5: Chuẩn bị Production, Render Free & Tài liệu (`docs/deploy.md`, `README.md`)

**Files:**
- Create: `docs/deploy.md`
- Create: `README.md`
- Verify: `package.json` (`npm run build`, `npm start`, `process.env.PORT`)

**Interfaces:**
- Produces: Tài liệu hướng dẫn deploy lên Render Free, cách kiểm tra sau deploy, cách rollback về phiên bản trước, giải thích rõ giới hạn lưu trữ dữ liệu trên Render Free, và `README.md` hướng dẫn chạy local.

- [ ] **Step 1: Viết `docs/deploy.md` và `README.md`**
- [ ] **Step 2: Chạy `npm run build` và `PORT=4567 npm start` kiểm tra thực tế ở máy cả UI lẫn API**
- [ ] **Step 3: Chạy lại `npm test` đảm bảo toàn bộ test suite vẫn xanh**
- [ ] **Step 4: Báo cáo kết quả, cập nhật `release-log.md` và chờ xác nhận commit**
