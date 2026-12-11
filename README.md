# Pinkly Book Store

## Deploy len Vercel

1. Import repository vao Vercel va de `Root Directory` la thu muc goc cua repository.
2. Tao MySQL database co the ket noi tu Internet, sau do import `database/schema.sql` va chay `npm run setup` voi thong tin database do.
3. Trong Vercel Project Settings > Environment Variables, them `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET` (chuoi ngau nhien dai) va `JWT_EXPIRES_IN=7d`.
4. Deploy lai sau khi cap nhat bien moi truong. Kiem tra `https://<domain>/api/health`; can nhan `database: connected` truoc khi dang nhap.

Co the deploy production tu terminal bang `npx vercel --prod` sau khi lien ket thu muc repository voi Vercel bang `npx vercel link`.

Website thương mại điện tử bán sách, xây dựng bằng Node.js, Express.js, MySQL và giao diện HTML/CSS/JavaScript. Dự án sử dụng kiến trúc MVC, JWT Authentication, phân quyền theo vai trò và RESTful API.

## Công nghệ

- Backend: Node.js, Express.js
- Database: MySQL/XAMPP
- Thư viện: mysql2, bcryptjs, jsonwebtoken, cors, dotenv
- Frontend: HTML5, CSS3, JavaScript, Bootstrap 5
- Kiến trúc: MVC với Routes, Controllers, Models, Middleware, Services
- Xác thực: JWT Bearer Token

## Cấu trúc thư mục

```text
webbansach-node/
├── database/
│   └── schema.sql
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── server.js
│   └── views/
├── .env.example
├── package.json
└── README.md
```

## Cài đặt

### 1. Yêu cầu

- Node.js 18 trở lên
- XAMPP hoặc MySQL
- npm

### 2. Cài dependencies

```bash
npm install
```

### 3. Cấu hình môi trường

Sao chép `.env.example` thành `.env`, sau đó cập nhật thông tin MySQL:

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=webbansach_node
JWT_SECRET=change-this-secret-key
JWT_EXPIRES_IN=7d
```

### 4. Khởi tạo database

Khởi động MySQL trong XAMPP, sau đó chạy:

```bash
npm run setup
npm run seed
```

Hoặc import thủ công `database/schema.sql` bằng phpMyAdmin.

### 5. Chạy ứng dụng

```bash
npm start
```

Mở trình duyệt: http://localhost:3000

Chế độ theo dõi thay đổi:

```bash
npm run dev
```

## Tài khoản mẫu

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | `admin@webbansach.local` | `Admin123!` |
| Staff | `staff@webbansach.local` | `Staff123!` |
| Customer | `customer@webbansach.local` | `Customer123!` |

## Phân quyền

### Guest

- Xem trang chủ, danh mục và sản phẩm.
- Tìm kiếm, lọc và xem chi tiết sản phẩm.
- Không thể đặt hàng, sử dụng giỏ hàng hoặc đánh giá khi chưa đăng nhập.

### Customer

- Quản lý thông tin cá nhân và mật khẩu.
- Quản lý địa chỉ giao hàng.
- Quản lý giỏ hàng của chính mình.
- Đặt hàng, thanh toán và xem lịch sử đơn hàng.
- Hủy đơn hàng khi trạng thái cho phép.
- Đánh giá sản phẩm đã mua trong đơn hàng hoàn thành.

### Staff

- Quản lý sản phẩm, danh mục và tồn kho.
- Xem danh sách đơn hàng.
- Xác nhận và cập nhật trạng thái đơn hàng.
- Không quản lý tài khoản Admin, phân quyền hoặc khuyến mãi.

### Admin

- Toàn quyền trên hệ thống.
- Quản lý tài khoản, vai trò và trạng thái tài khoản.
- Quản lý sản phẩm, danh mục, đơn hàng, thanh toán và khuyến mãi.
- Xem Dashboard, thống kê doanh thu và nhật ký hoạt động.

## API chính

### Xác thực

- `POST /api/auth/register` — đăng ký tài khoản
- `POST /api/auth/login` — đăng nhập
- `GET /api/auth/me` — lấy thông tin người dùng
- `PUT /api/auth/me` — cập nhật thông tin
- `PUT /api/auth/password` — đổi mật khẩu

### Sản phẩm

- `GET /api/products` — danh sách và phân trang
- `GET /api/products/filters` — danh mục và thương hiệu
- `GET /api/products/:slug` — chi tiết sản phẩm
- `POST /api/products` — thêm sản phẩm, Admin/Staff
- `PUT /api/products/:id` — sửa sản phẩm, Admin/Staff
- `DELETE /api/products/:id` — xóa sản phẩm, Admin

### Giỏ hàng

- `GET /api/cart`
- `POST /api/cart`
- `PUT /api/cart/:id`
- `DELETE /api/cart/:id`

### Đơn hàng

- `POST /api/orders` — tạo đơn hàng
- `GET /api/orders/my` — lịch sử đơn hàng
- `GET /api/orders/:id` — chi tiết đơn hàng
- `PUT /api/orders/:id/cancel` — khách hủy đơn
- `GET /api/orders/admin/all` — danh sách đơn cho Admin/Staff
- `PUT /api/orders/admin/:id/status` — cập nhật trạng thái
- `DELETE /api/orders/admin/:id` — xóa đơn, Admin

### Địa chỉ và đánh giá

- `GET /api/addresses`
- `POST /api/addresses`
- `PUT /api/addresses/:id`
- `DELETE /api/addresses/:id`
- `GET /api/reviews/product/:productId`
- `POST /api/reviews`

### Quản trị

- `GET /api/admin/stats`
- `GET /api/admin/users`
- `PUT /api/admin/users/:id`
- `DELETE /api/admin/users/:id`
- `GET /api/admin/categories`
- `POST /api/admin/categories`
- `PUT /api/admin/categories/:id`
- `DELETE /api/admin/categories/:id`
- `GET /api/admin/coupons`
- `POST /api/admin/coupons`
- `PUT /api/admin/coupons/:id`
- `DELETE /api/admin/coupons/:id`

## Định dạng API danh sách

```json
{
  "success": true,
  "message": "Lấy danh sách sản phẩm thành công",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0
  }
}
```

## Bảo mật

- Mật khẩu được mã hóa bằng bcrypt.
- API quản trị được bảo vệ bằng JWT và middleware phân quyền.
- Câu truy vấn sử dụng tham số để tránh SQL Injection.
- Không lưu JWT hoặc mật khẩu thô trong database.
- Cấu hình khóa bí mật nằm trong file `.env`.

## Database

File `database/schema.sql` chứa:

- users, categories, products, product_images
- carts, cart_items
- orders, order_items, payments
- coupons
- addresses, reviews, activity_logs
- khóa chính, khóa ngoại và dữ liệu mẫu

## Kiểm tra nhanh

```bash
npm audit
npm start
```

Sau đó truy cập:

- Trang khách: http://localhost:3000
- Danh sách sản phẩm: http://localhost:3000/api/products?page=1&limit=10
- phpMyAdmin: http://localhost/phpmyadmin

## Huấn luyện chatbot gợi ý sản phẩm

Chatbot hiện dùng rule-based training qua file:

```text
src/data/chat-training.json
```

Mỗi intent gồm:

- `name`: tên hành động.
- `examples`: các câu người dùng có thể nhập.
- `category`: slug danh mục sản phẩm, ví dụ `kinh-doanh`.
- `featured`: `true` nếu ưu tiên sản phẩm nổi bật.
- `newest`: `true` nếu ưu tiên sản phẩm mới.
- `response`: câu phản hồi dành cho intent.

Sau khi sửa file JSON, khởi động lại server bằng `npm start`. Chatbot sẽ đọc dữ liệu training mới và lọc sản phẩm trực tiếp từ MySQL.

Để dùng AI sinh ngôn ngữ thông minh hơn, có thể tích hợp Ollama hoặc OpenAI bằng:

1. Thêm API key trong `.env`.
2. Thêm provider trong `src/routes/chat.routes.js`.
3. Gửi lịch sử chat cùng danh sách sản phẩm truy vấn được cho model.
4. Giữ validation và giới hạn dữ liệu để model không thay đổi database hoặc làm rò rỉ thông tin.
