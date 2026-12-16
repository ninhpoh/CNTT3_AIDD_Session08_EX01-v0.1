# AGENTS.md – Mini Room Booking

Tài liệu quy tắc làm việc cho AI Agent trong repository `mini-room-booking`.

## 1. Công nghệ & Kiến trúc
- **Runtime:** Node.js (v22+)
- **Backend:** Express (một tiến trình Node duy nhất phục vụ cả API `/api/*` và giao diện tĩnh `public/`).
- **Frontend:** HTML, CSS, JavaScript thuần (tiếng Việt, responsive cho desktop và mobile).
- **Lưu trữ:** Trong bộ nhớ server (in-memory), không dùng database, không đăng nhập, không thanh toán.
- **Test:** Node.js built-in test runner (`node --test`).
- **Deploy:** Render Free (`PORT` lấy từ `process.env.PORT`).

## 2. Quy trình phát triển (Spec-Driven & TDD)
1. **Tuân thủ Spec:** Mọi thay đổi phải khớp với `docs/specs/2026-12-16-mini-room-booking-spec.md`. Không tự ý thêm tính năng ngoài spec.
2. **TDD (Test-Driven Development):** Viết test trước -> chạy thấy fail (RED) -> viết code tối thiểu để pass (GREEN) -> chạy toàn bộ test suite -> refactor nếu cần.
3. **Làm từng task theo Plan:** Thực hiện tuần tự theo `docs/plans/2026-12-16-mini-room-booking-plan.md`. Sau mỗi task:
   - Báo cáo file đã thay đổi và kết quả test thực tế.
   - Hướng dẫn người dùng kiểm tra thủ công.
   - Cập nhật `release-log.md`.
   - Chờ người dùng xác nhận đạt trước khi `git commit` cho task đó.
4. **Không giả mạo kết quả:** Chỉ báo cáo test/lệnh đã chạy thực tế sau lần sửa cuối cùng.

## 3. Bảo mật & Phạm vi
- Không đưa mật khẩu, API key, token vào repo, log hay chat.
- Không sửa hoặc xóa các file đề bài ở thư mục cha (`../homework.md`, `../prompt-deploy.txt`, `../templates/`).
