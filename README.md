# Thư Đông Bookstore

Website bán sách gồm React, Express và TiDB/MySQL. Mã nguồn được chia thành ba khu vực chính:

- `frontend/`: giao diện React/Vite.
- `backend/src/`: API Express theo MVC (`models`, `controllers`, `routes`, `middleware`, `config`).
- `database/`: schema MariaDB và danh sách trường để rà soát.

## Database

Schema chuẩn: `database/schema.sql` — đúng 15 bảng, mỗi bảng tối đa 15 trường. Danh sách tên trường đầy đủ: `database/SCHEMA.md`.

Các bảng: `nguoi_dung`, `phan_quyen_nguoi_dung`, `nhat_ky_dang_nhap`, `dia_chi`, `danh_muc`, `san_pham`, `gio_hang`, `chi_tiet_gio_hang`, `yeu_thich`, `ma_giam_gia`, `don_hang`, `chi_tiet_don_hang`, `lich_su_trang_thai_don`, `thanh_toan`, `danh_gia`. Danh sách ảnh được lưu trong cột JSON `san_pham.danh_sach_hinh_anh`.

Đã bỏ bảng và chức năng nhật ký hoạt động hệ thống, CMS/banner, quản lý thương hiệu riêng, chatbot huấn luyện, phiếu giao dịch kho, hỗ trợ, hoàn trả riêng, thuộc tính/biến thể sản phẩm. Nhật ký đăng nhập vẫn được giữ để hỗ trợ khóa tài khoản sau nhiều lần nhập sai mật khẩu. Lịch sử trạng thái đơn là lịch sử nghiệp vụ đơn hàng.

### Cài vào XAMPP

1. Bật **MySQL** trong XAMPP Control Panel.
2. Điền thông tin kết nối trong `.env` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
3. Chạy `npm run setup`, hoặc nhập `database/schema.sql` trong phpMyAdmin.

`npm run setup` dùng `CREATE DATABASE/TABLE IF NOT EXISTS`, không xóa database hiện có. Nếu phát hiện bảng ảnh cũ, script chuyển đường dẫn ảnh sang `san_pham.danh_sach_hinh_anh` rồi mới bỏ bảng cũ. Hãy chọn đúng cấu hình database trước khi chạy.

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

## Triển khai Vercel với TiDB Cloud

Vercel không tự đọc `.env` trên máy. Trong Vercel, import repo với **Root Directory** là thư mục gốc, sau đó vào **Settings → Environment Variables** và thêm các biến sau cho Production (và Preview nếu cần):

| Biến | Giá trị |
| --- | --- |
| `DB_HOST` | Host TiDB Cloud trong mục **Connect** |
| `DB_PORT` | `4000` |
| `DB_USER` | Username TiDB Cloud |
| `DB_PASSWORD` | Password TiDB Cloud |
| `DB_NAME` | `cua_hang_sach` |
| `DB_SSL` | `true` |
| `JWT_SECRET` | Chuỗi bí mật ngẫu nhiên, dài, riêng cho production |
| `JWT_EXPIRES_IN` | `7d` (tùy chọn) |

Không đưa password hoặc `JWT_SECRET` vào Git. Trước khi push giao diện mới, chạy `npm run build` tại thư mục repo; entrypoint Express ở `index.js`, frontend build vào `public/`. Trong Project Settings để **Output Directory** trống (không đặt `public`) để Vercel tìm thấy entrypoint Express ở repo root. TiDB Cloud yêu cầu TLS, ứng dụng tự bật TLS khi `DB_HOST` có đuôi `.tidbcloud.com`.

Sau deploy, kiểm tra `https://<domain>/api/products?limit=1` phải trả JSON với HTTP 200. Nếu đăng nhập báo lỗi database, kiểm tra runtime logs của deployment và đảm bảo các biến TiDB trên Vercel trỏ đúng cluster/database đã chứa tài khoản quản trị.
