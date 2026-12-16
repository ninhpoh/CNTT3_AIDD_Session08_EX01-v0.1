# Mini Room Booking (v0.1)

Ứng dụng đặt phòng họp đơn giản bằng tiếng Việt, giao diện responsive cho desktop và mobile, chạy trên một tiến trình Node.js + Express duy nhất với dữ liệu lưu trong bộ nhớ server (in-memory).

## Chức năng chính
- Hiển thị 3 phòng họp mẫu: `Phòng A` (4 người), `Phòng B` (8 người), `Phòng C` (12 người).
- Khởi tạo sẵn 2 lịch đặt phòng mẫu cho ngày hôm nay (theo múi giờ Việt Nam `UTC+7`).
- Đặt phòng với đầy đủ kiểm tra hợp lệ: không bỏ trống, không nhận tên chỉ có dấu cách, không đặt ngày quá khứ, `giờ bắt đầu < giờ kết thúc`, chặn trùng lịch cùng phòng, cho phép hai lịch liền kề nhau.
- Xem danh sách đặt phòng và hủy lịch (chuyển sang `Đã hủy`, không xóa bản ghi, không cho hủy lại).

## Chạy ở máy (Local)

Yêu cầu: Node.js v22 trở lên.

```bash
cd mini-room-booking
npm install
npm run build
npm start
```

Mở trình duyệt tại `http://localhost:3000`.

Để đổi cổng (ví dụ `4567`):
```powershell
$env:PORT=4567; npm start
```

## Chạy test tự động

Sử dụng Node.js built-in test runner (`node --test`):

```bash
npm test
```

## Tài liệu liên quan
- Spec: [docs/specs/2026-12-16-mini-room-booking-spec.md](docs/specs/2026-12-16-mini-room-booking-spec.md)
- Plan: [docs/plans/2026-12-16-mini-room-booking-plan.md](docs/plans/2026-12-16-mini-room-booking-plan.md)
- Hướng dẫn Deploy & Rollback: [docs/deploy.md](docs/deploy.md)
- Kiểm thử nghiệm thu: [acceptance-test.md](acceptance-test.md)
- Nhật ký phát hành: [release-log.md](release-log.md)
