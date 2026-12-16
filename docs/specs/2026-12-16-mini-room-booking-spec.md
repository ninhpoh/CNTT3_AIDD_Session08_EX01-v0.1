# Spec: Mini Room Booking (v0.1)

**Ngày:** 2026-12-16  
**Trạng thái:** Chờ duyệt

## 1. Mục tiêu & Phạm vi
Xây dựng ứng dụng đặt phòng họp đơn giản **Mini Room Booking** bằng tiếng Việt, giao diện responsive (desktop & mobile), chạy trên một tiến trình Node.js + Express duy nhất, lưu dữ liệu trên bộ nhớ server (in-memory) và sẵn sàng triển khai lên Render Free.

### Không nằm trong phạm vi (Non-goals)
- Không sử dụng database (SQLite/Postgres/MongoDB).
- Không có đăng nhập, phân quyền, thanh toán, gửi email/thông báo.
- Không có chỉnh sửa lịch đã đặt hoặc xóa vĩnh viễn bản ghi.

## 2. Kiến trúc & Phương án kỹ thuật
- **Phương án chọn:** Một tiến trình Node.js + Express duy nhất phục vụ API JSON dưới `/api/*` và các file tĩnh (`HTML/CSS/JS` thuần) trong thư mục `public/`. Tách biệt logic nghiệp vụ và lưu trữ in-memory vào module riêng (`src/bookingService.js`) để unit test bằng `node --test` độc lập với HTTP layer (`src/app.js`).
- **Lý do:** Đáp ứng đúng yêu cầu công nghệ, dễ chạy bằng `npm start`, dễ deploy lên Render Free qua cổng `process.env.PORT`. Các phương án tách frontend/backend riêng hoặc dùng database đều bị loại vì trái với ràng buộc công nghệ và làm phức tạp việc deploy một tiến trình.

## 3. Mô hình dữ liệu & Dữ liệu mẫu (Seed Data)

### 3.1. Phòng họp (`Room`)
Khởi tạo cố định 3 phòng họp mẫu:
| `id` | `name` | `capacity` |
|---|---|---|
| `room-a` | `Phòng A` | `4` |
| `room-b` | `Phòng B` | `8` |
| `room-c` | `Phòng C` | `12` |

### 3.2. Lịch đặt phòng (`Booking`)
| Trường | Kiểu | Mô tả |
|---|---|---|
| `id` | `string` | Mã định danh duy nhất (ví dụ: `bk-1`, `bk-2`, ...) |
| `bookerName` | `string` | Tên người đặt (đã trim khoảng trắng đầu/cuối) |
| `roomId` | `string` | Tham chiếu `Room.id` (`room-a`, `room-b`, `room-c`) |
| `date` | `string` | Ngày đặt, định dạng `YYYY-MM-DD` |
| `startTime` | `string` | Giờ bắt đầu, định dạng `HH:MM` (24h, `00:00`–`23:59`) |
| `endTime` | `string` | Giờ kết thúc, định dạng `HH:MM` (24h, `00:00`–`23:59`) |
| `status` | `string` | `"Đang đặt"` hoặc `"Đã hủy"` |
| `createdAt` | `string` | ISO timestamp lúc tạo |

### 3.3. Dữ liệu đặt phòng mẫu khi khởi động
Khi server khởi động (hoặc reset store), tạo sẵn **2 lịch đặt phòng mẫu cho ngày hôm nay** (theo múi giờ Việt Nam `UTC+7`):
1. `bk-1`: `Nguyễn Văn An`, `room-a` (Phòng A), ngày hôm nay, `09:00` – `10:30`, trạng thái `"Đang đặt"`.
2. `bk-2`: `Trần Thị Bình`, `room-b` (Phòng B), ngày hôm nay, `14:00` – `15:30`, trạng thái `"Đã hủy"`.

> **Lưu ý:** Dữ liệu lưu trong RAM nên sẽ trở về dữ liệu mẫu ban đầu khi server restart, sleep hoặc deploy lại.

## 4. Quy tắc nghiệp vụ & Kiểm tra dữ liệu (Validation)

1. **Các trường bắt buộc:** `bookerName`, `roomId`, `date`, `startTime`, `endTime` đều phải có và không được rỗng.
2. **Tên người đặt:** Không chấp nhận chuỗi rỗng hoặc chỉ chứa khoảng trắng (`bookerName.trim().length === 0`). Giá trị lưu trữ được `.trim()`.
3. **Phòng hợp lệ:** `roomId` phải thuộc danh sách 3 phòng mẫu (`room-a`, `room-b`, `room-c`).
4. **Ngày hợp lệ & không ở quá khứ:**
   - Định dạng `YYYY-MM-DD` và phải là ngày lịch hợp lệ (ví dụ không chấp nhận `2026-02-30`).
   - Không được nhỏ hơn ngày hôm nay tính theo múi giờ Việt Nam (`UTC+7` / `Asia/Ho_Chi_Minh`).
   - **Cho phép** đặt bất kỳ khung giờ hợp lệ nào trong ngày hôm nay (kể cả giờ đã qua trong ngày).
5. **Giờ hợp lệ:**
   - `startTime` và `endTime` phải đúng định dạng `HH:MM` (`00:00`–`23:59`).
   - `startTime < endTime` (không bằng nhau, không lớn hơn).
6. **Kiểm tra trùng lịch:**
   - Chỉ kiểm tra với các lịch **cùng `roomId`**, **cùng `date`** và có trạng thái **`"Đang đặt"`**.
   - Hai khung giờ `[startA, endA]` và `[startB, endB]` trùng nhau khi `startA < endB && endA > startB`.
   - **Cho phép hai lịch liền kề nhau:** ví dụ `09:00–10:00` và `10:00–11:00` không trùng (`10:00 < 10:00` là sai).
   - **Lịch `"Đã hủy"` không chiếm khung giờ:** được phép đặt đè lên khung giờ của lịch đã hủy.
7. **Hủy lịch:**
   - Chuyển `status` từ `"Đang đặt"` sang `"Đã hủy"`, **không xóa bản ghi**.
   - Nếu lịch không tồn tại -> lỗi `404`.
   - Nếu lịch đã ở trạng thái `"Đã hủy"` -> từ chối hủy lại (lỗi `409 Conflict`).

## 5. Giao diện API (HTTP JSON)

| Method & Path | Mô tả | Status & Response |
|---|---|---|
| `GET /api/health` | Kiểm tra server sống | `200` `{ "status": "ok" }` |
| `GET /api/rooms` | Lấy danh sách 3 phòng họp | `200` `{ "rooms": [...] }` |
| `GET /api/bookings` | Lấy danh sách đặt phòng (kèm tên phòng, sức chứa) | `200` `{ "bookings": [...] }` (mới nhất hoặc theo ngày/giờ tăng dần) |
| `POST /api/bookings` | Tạo lịch đặt phòng mới | `201` `{ "booking": {...} }` hoặc `400`/`409` `{ "error": "..." }` |
| `PATCH /api/bookings/:id/cancel` | Hủy lịch đặt phòng | `200` `{ "booking": {...} }` hoặc `404`/`409` `{ "error": "..." }` |

- Nếu body JSON gửi lên bị lỗi cú pháp -> trả `400` `{ "error": "Dữ liệu JSON không hợp lệ." }`.
- Tất cả thông báo lỗi trả về bằng tiếng Việt rõ ràng để hiển thị trực tiếp trên giao diện.

## 6. Giao diện người dùng (UI)
- **Ngôn ngữ:** 100% tiếng Việt.
- **Responsive:** Hoạt động tốt trên cả màn hình desktop (`>= 768px`) và mobile (`375px` trở lên), không tràn ngang, nút bấm đủ lớn dễ chạm.
- **Các khu vực chính:**
  1. **Header & Lưu ý dữ liệu:** Tiêu đề "Mini Room Booking" và ghi chú ngắn gọn cho người dùng thử rằng dữ liệu lưu tạm trên server, có thể quay về dữ liệu mẫu khi server khởi động lại.
  2. **Danh sách phòng họp (3 thẻ):** Hiển thị tên phòng và sức chứa (`Phòng A – 4 người`, `Phòng B – 8 người`, `Phòng C – 12 người`).
  3. **Form đặt phòng:**
     - Tên người đặt (`input type="text"`)
     - Chọn phòng (`select` 3 phòng)
     - Ngày (`input type="date"`, mặc định là ngày hôm nay theo giờ địa phương)
     - Giờ bắt đầu & Giờ kết thúc (`input type="time"`)
     - Nút "Đặt phòng" + vùng hiển thị thông báo thành công / lỗi.
  4. **Danh sách đặt phòng:**
     - Hiển thị: Người đặt, Phòng, Ngày, Khung giờ (`startTime - endTime`), Trạng thái (badge `"Đang đặt"` / `"Đã hủy"`).
     - Nút **"Hủy lịch"** chỉ hiển thị (hoặc chỉ bấm được) với lịch `"Đang đặt"`. Lịch `"Đã hủy"` không cho phép hủy lại.
     - Tự động cập nhật danh sách sau khi đặt phòng hoặc hủy lịch thành công.
