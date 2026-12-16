# Thư Đông Bookstore

Website bán sách gồm React, Express và MariaDB. Mã nguồn được chia thành ba khu vực chính:

- `frontend/`: giao diện React/Vite.
- `backend/src/`: API Express theo MVC (`models`, `controllers`, `routes`, `middleware`, `config`).
- `database/`: schema MariaDB và danh sách trường để rà soát.

## Database

Schema chuẩn: `database/schema.sql` — đúng 15 bảng, mỗi bảng tối đa 15 trường. Danh sách tên trường đầy đủ: `database/SCHEMA.md`.

Các bảng: `nguoi_dung`, `phan_quyen_nguoi_dung`, `nhat_ky_dang_nhap`, `dia_chi`, `danh_muc`, `san_pham`, `hinh_anh_san_pham`, `gio_hang`, `chi_tiet_gio_hang`, `ma_giam_gia`, `don_hang`, `chi_tiet_don_hang`, `lich_su_trang_thai_don`, `thanh_toan`, `danh_gia`.

Đã bỏ bảng và chức năng nhật ký hoạt động hệ thống, CMS/banner, quản lý thương hiệu riêng, chatbot huấn luyện, phiếu giao dịch kho, hỗ trợ, hoàn trả riêng, thuộc tính/biến thể sản phẩm. Nhật ký đăng nhập vẫn được giữ để hỗ trợ khóa tài khoản sau nhiều lần nhập sai mật khẩu. Lịch sử trạng thái đơn là lịch sử nghiệp vụ đơn hàng.

### Cài vào XAMPP

1. Bật **MySQL** trong XAMPP Control Panel.
2. Điền thông tin kết nối trong `.env` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
3. Chạy `npm run setup`, hoặc nhập `database/schema.sql` trong phpMyAdmin.

**Lưu ý:** schema được đặt để thay mới database `DB_NAME`; thao tác này xóa toàn bộ dữ liệu hiện có trong đúng database đó. Theo yêu cầu, dự án không tạo bản sao lưu hay dữ liệu mẫu.

## Chạy ứng dụng

```powershell
npm install
npm start
```

Mở `http://localhost:3000`. Để chạy giao diện phát triển bằng Vite: `npm run frontend:dev` (cổng 5173, API chuyển tiếp sang cổng 3000). Biên dịch giao diện: `npm run build`.

Không có tài khoản mẫu. Tạo tài khoản từ chức năng đăng ký; tài khoản quản trị cần được thiết lập riêng trong database.

## API

- `GET /api/docs`: trang tài liệu API.
- `GET /api/docs.json`: OpenAPI JSON.
- Nhóm chính: `/api/auth`, `/api/products`, `/api/cart`, `/api/addresses`, `/api/orders`, `/api/admin`, `/api/staff`, `/api/reviews`.

## Vercel

GitHub lưu mã nguồn, không cung cấp database. Khi triển khai, cấu hình các biến `.env` trên Vercel và dùng MySQL/MariaDB có thể truy cập từ Internet; sau đó nhập schema vào database trước khi dùng đăng nhập.
