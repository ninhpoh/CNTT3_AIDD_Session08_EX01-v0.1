# Hướng dẫn Deploy – Mini Room Booking (v0.1)

Tài liệu hướng dẫn chuẩn bị production, triển khai lên **Render Free**, kiểm tra sau khi phát hành và cách quay lại phiên bản trước (rollback).

---

## 1. Cấu hình chạy Production (Một tiến trình Node duy nhất)

- Ứng dụng chạy bằng một tiến trình Node.js duy nhất (`src/server.js`), phục vụ đồng thời:
  - Giao diện tĩnh (`HTML/CSS/JS`) trong thư mục `public/` tại `/`.
  - API JSON tại `/api/*` (`/api/health`, `/api/rooms`, `/api/bookings`, `/api/bookings/:id/cancel`).
- **Cổng mạng (`PORT`):** Server tự động đọc `process.env.PORT` (mặc định `3000` khi chạy local).
- **Lệnh build & chạy:**
  - Build: `npm run build`
  - Start: `npm start`

### Biến môi trường
| Biến | Bắt buộc | Mặc định | Mô tả |
|---|---|---|---|
| `PORT` | Không (Render tự cấp) | `3000` | Cổng HTTP server lắng nghe |
| `NODE_ENV` | Khuyến nghị (`production`) | - | Môi trường chạy |

> **Bảo mật:** Ứng dụng không dùng API key, token hay mật khẩu. Không đưa bất kỳ file `.env` hoặc secrets nào lên Git.

---

## 2. Chạy thử chế độ Production ở máy (Local)

```bash
cd mini-room-booking
npm install
npm run build
# Windows PowerShell:
$env:PORT=4567; npm start
```

Mở trình duyệt truy cập:
- Giao diện: `http://localhost:4567/`
- Kiểm tra API: `http://localhost:4567/api/health` và `http://localhost:4567/api/rooms`

---

## 3. Các bước đưa lên Render Free

1. **Đẩy code lên GitHub:**
   - Tạo repository mới trên GitHub (ví dụ `mini-room-booking`).
   - Từ thư mục `mini-room-booking/`, thêm remote và push nhánh chính (`main` hoặc `master`):
     ```bash
     git remote add origin <URL_REPO_GITHUB>
     git push -u origin master
     ```
2. **Tạo Web Service trên Render:**
   - Đăng nhập [Render Dashboard](https://dashboard.render.com/) -> chọn **New +** -> **Web Service**.
   - Kết nối tài khoản GitHub và chọn repository `mini-room-booking`.
3. **Cấu hình dịch vụ:**
   - **Runtime:** `Node`
   - **Branch:** `master` (hoặc `main` tùy repo của bạn)
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/api/health`
4. **Deploy:**
   - Bấm **Create Web Service** và chờ quá trình build & start hoàn tất (`Live`).
5. **Kiểm tra trên Internet & Điện thoại:**
   - Mở link `https://<ten-dich-vu>.onrender.com` trên máy tính và điện thoại.
   - Kiểm tra 2 tiêu chí chính: đặt phòng mới thành công và hủy lịch thành công.
6. **Gắn tag `v0.1`:**
   - Sau khi xác nhận bản chạy trên mạng hoạt động đúng, gắn tag `v0.1` vào đúng commit đã deploy:
     ```bash
     git tag v0.1
     git push origin v0.1
     ```

---

## 4. Giới hạn dữ liệu trên Render Free

- **Ngủ tự động (Spin down):** Gói Render Free sẽ đưa dịch vụ vào trạng thái ngủ sau khoảng **15 phút** không có truy cập. Lần mở lại đầu tiên có thể mất khoảng **~1 phút** để khởi động lại.
- **Mất dữ liệu lưu cục bộ (In-memory & SQLite):**
  - Hệ thống tệp (filesystem) trên Render Free là tạm thời (ephemeral): nếu ứng dụng lưu file **SQLite** cục bộ trên đĩa thì toàn bộ dữ liệu SQLite cũng bị mất mỗi khi dịch vụ ngủ, khởi động lại hoặc deploy lại.
  - Phiên bản `v0.1` của Mini Room Booking lưu dữ liệu trực tiếp trong **bộ nhớ RAM của server** (không dùng database), nên hành vi cũng tương tự: mỗi lần server ngủ, restart hoặc redeploy, các lịch đặt mới sẽ mất và hệ thống tự khởi tạo lại **3 phòng họp mẫu + 2 lịch mẫu ban đầu**.
  - Thông báo này đã được hiển thị rõ trên giao diện cho người dùng thử.

---

## 5. Cách quay lại bản trước (Rollback)

### Cách 1: Rollback nhanh trên Render Dashboard
1. Vào **Render Dashboard** -> chọn Web Service `mini-room-booking`.
2. Mở tab **Events** hoặc **Deploys**.
3. Tìm bản deploy ổn định trước đó -> bấm **Rollback to this deploy** (hoặc **Redeploy**).

### Cách 2: Rollback bằng Git
1. Xem lịch sử commit:
   ```bash
   git log --oneline
   ```
2. Tạo commit đảo ngược thay đổi lỗi (an toàn, không xóa lịch sử):
   ```bash
   git revert <commit_hash_bi_loi>
   git push origin master
   ```
3. Render sẽ tự động build và deploy lại phiên bản trước đó (hoặc bấm **Manual Deploy -> Deploy latest commit**).
