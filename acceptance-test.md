# Acceptance Test – Mini Room Booking (v0.1)

Đối chiếu từng tiêu chí từ `docs/specs/2026-12-16-mini-room-booking-spec.md`. Chỉ đánh dấu `[x]` sau khi đã tự kiểm tra thực tế và có bằng chứng.

## 1. Chức năng cốt lõi (Nghiệm thu)
- [ ] **AC-01 – Hiển thị 3 phòng họp mẫu:** Trang chủ hiển thị đủ `Phòng A` (4 người), `Phòng B` (8 người), `Phòng C` (12 người).
- [ ] **AC-02 – Dữ liệu mẫu ban đầu:** Khi mới khởi động server, danh sách đặt phòng có sẵn 2 lịch mẫu cho ngày hôm nay (1 `Đang đặt`, 1 `Đã hủy`).
- [ ] **AC-03 – Đặt phòng thành công:** Nhập đầy đủ tên, phòng, ngày (>= hôm nay), giờ bắt đầu < giờ kết thúc -> tạo thành công, hiển thị ngay trong danh sách với trạng thái `Đang đặt`.
- [ ] **AC-04 – Xem danh sách đặt phòng:** Danh sách hiển thị rõ tên người đặt, tên phòng, ngày, khung giờ và trạng thái.
- [ ] **AC-05 – Hủy lịch thành công:** Bấm `Hủy lịch` trên bản ghi `Đang đặt` -> chuyển sang trạng thái `Đã hủy`, bản ghi vẫn còn trong danh sách (không bị xóa).
- [ ] **AC-06 – Không hủy lại lịch đã hủy:** Bản ghi `Đã hủy` không cho phép hủy lại trên UI và API trả lỗi `409`.

## 2. Kiểm tra dữ liệu & Trường hợp biên
- [ ] **EC-01 – Bỏ trống trường bắt buộc:** Gửi thiếu tên / phòng / ngày / giờ bắt đầu / giờ kết thúc -> báo lỗi tiếng Việt rõ ràng, không tạo bản ghi.
- [ ] **EC-02 – Tên chỉ có khoảng trắng:** Nhập `"   "` -> bị từ chối với thông báo lỗi.
- [ ] **EC-03 – Ngày trong quá khứ:** Chọn ngày nhỏ hơn hôm nay (theo `UTC+7`) -> bị từ chối.
- [ ] **EC-04 – Ngày hôm nay với khung giờ bất kỳ:** Chọn ngày hôm nay với giờ hợp lệ (`startTime < endTime`) -> đặt thành công.
- [ ] **EC-05 – Giờ bắt đầu >= giờ kết thúc:** Nhập `10:00 - 10:00` hoặc `11:00 - 10:00` -> bị từ chối.
- [ ] **EC-06 – Trùng lịch cùng phòng:** Đặt khung giờ giao nhau trên cùng phòng và cùng ngày với lịch `Đang đặt` -> bị từ chối.
- [ ] **EC-07 – Hai lịch liền kề nhau:** Đặt `10:30 - 11:30` ngay sau lịch `09:00 - 10:30` cùng phòng -> **cho phép** đặt thành công.
- [ ] **EC-08 – Đặt đè lên lịch đã hủy:** Đặt trùng khung giờ với một lịch đang có trạng thái `Đã hủy` cùng phòng -> **cho phép** đặt thành công.
- [ ] **EC-09 – Cùng giờ nhưng khác phòng:** Đặt cùng khung giờ ở `Phòng B` khi `Phòng A` đang có lịch -> **cho phép** đặt thành công.

## 3. Giao diện, Production & Deploy
- [ ] **UI-01 – Giao diện tiếng Việt:** Toàn bộ nhãn, nút bấm, trạng thái, thông báo lỗi đều là tiếng Việt.
- [ ] **UI-02 – Responsive Desktop & Mobile:** Hiển thị gọn gàng trên màn hình desktop và điện thoại (`~375px`), không tràn ngang, thao tác đặt & hủy thuận tiện.
- [ ] **UI-03 – Thông báo giới hạn dữ liệu:** Giao diện có ghi chú rõ dữ liệu có thể trở về mẫu khi server restart/sleep.
- [ ] **OPS-01 – Chạy bằng `npm start` & `PORT` động:** `npm run build` rồi `PORT=4567 npm start` phục vụ cả UI và API tại `http://localhost:4567`.
- [ ] **OPS-02 – Test tự động:** `npm test` chạy toàn bộ test suite bằng Node.js built-in test runner và pass 100%.
