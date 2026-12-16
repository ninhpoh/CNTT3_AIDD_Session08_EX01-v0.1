# Nhật ký bản 0.1

Link chạy: [https://cntt3-aidd-session08-ex01-v0-1.onrender.com/](https://cntt3-aidd-session08-ex01-v0-1.onrender.com/)
Dịch vụ dùng: Render Free
Commit gắn tag v0.1: 

## Từng task trong plan

| Task | Lời giao (tóm tắt) | Bạn kiểm bằng cách | Kết quả | Chỗ agent làm lệch |
|---|---|---|---|---|
| Task 1 | Khởi tạo cấu trúc Node.js, cấu hình npm & `GET /api/health` | Chạy `npm test` và thử gọi `GET /api/health` | Đạt | Không có |
| Task 2 | Logic nghiệp vụ & In-memory Store (`bookingService`) | Chạy `npm test` kiểm tra validation, trùng lịch, liền kề, hủy lịch, múi giờ UTC+7 | Đạt | Không có |
| Task 3 | Tích hợp API Endpoints vào Express (`src/app.js`) | Chạy `npm test` (integration test API) và thử gọi `/api/rooms`, `/api/bookings` | Đạt | Không có |
| Task 4 | Giao diện tiếng Việt Responsive (`public/`) | Chạy `npm test`, mở `http://localhost:3000` trên desktop & mobile (~375px), thử đặt & hủy lịch | Đạt | Không có |
| Task 5 | Chuẩn bị Production, Render Free, `docs/deploy.md`, `README.md` | Chạy `npm run build` và `PORT=4567 npm start`, kiểm tra `/` và `/api/health`, đọc `docs/deploy.md` | Đạt | Không có |

## Tiêu chí nghiệm thu của spec

| Tiêu chí | Ở máy | Trên mạng |
|---|---|---|
| AC-01: Hiển thị 3 phòng họp mẫu (A: 4, B: 8, C: 12) | | |
| AC-02: Có sẵn dữ liệu mẫu ban đầu khi khởi động | | |
| AC-03: Đặt phòng thành công và hiện trong danh sách | | |
| AC-04: Xem danh sách đặt phòng đầy đủ thông tin | | |
| AC-05: Hủy lịch chuyển sang "Đã hủy", không xóa bản ghi | | |
| AC-06: Không cho hủy lại lịch đã hủy | | |
| EC-01..05: Kiểm tra rỗng, khoảng trắng, ngày quá khứ, giờ bắt đầu < kết thúc | | |
| EC-06..09: Chặn trùng lịch, cho phép liền kề, đặt đè lịch đã hủy, khác phòng | | |
| UI-01..02: Giao diện tiếng Việt, responsive desktop & mobile | | |

## Cách quay lại bản trước

1. **Trên Render Dashboard:** Mở Web Service -> tab **Events** / **Deploys** -> chọn bản deploy ổn định trước đó -> bấm **Rollback to this deploy** (hoặc **Redeploy**).
2. **Qua Git:** Chạy `git revert <commit_hash_bi_loi>` rồi `git push` để tạo commit đảo ngược an toàn và kích hoạt Render deploy lại bản ổn định (chi tiết trong `docs/deploy.md`).

## Giới hạn người dùng thử cần biết

- Dữ liệu đặt phòng được lưu trực tiếp trong bộ nhớ RAM của server (không dùng cơ sở dữ liệu).
- Trên gói miễn phí của Render (Render Free), dịch vụ sẽ tự ngủ sau khoảng 15 phút không có truy cập; lần mở lại đầu tiên có thể mất khoảng 1 phút.
- Khi server ngủ, khởi động lại hoặc deploy lại, toàn bộ lịch đặt phòng mới tạo sẽ mất và dữ liệu quay về dữ liệu mẫu ban đầu.
