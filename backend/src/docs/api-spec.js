
const endpointRows = [
  ['GET', '/categories', 'Danh sách danh mục sách', 'Công khai', 'Danh mục'],
  ['GET', '/products', 'Danh sách, tìm kiếm và lọc sách', 'Công khai', 'Sách'],
  ['GET', '/products/filters', 'Danh mục và thương hiệu dùng cho bộ lọc', 'Công khai', 'Sách'],
  ['GET', '/products/{slug}', 'Chi tiết sách theo slug', 'Công khai', 'Sách'],
  ['GET', '/reviews/product/{productId}', 'Đánh giá đã duyệt của sách', 'Công khai', 'Đánh giá'],
  ['GET', '/reviews/eligible-orders/{productId}', 'Đơn đã giao của tôi có thể đánh giá sách', 'customer', 'Đánh giá'],
  ['POST', '/reviews', 'Gửi đánh giá sách đã mua', 'customer', 'Đánh giá', 'product_id, order_id, rating, comment'],

  ['POST', '/auth/register', 'Đăng ký tài khoản', 'Công khai', 'Xác thực', 'name, email, password, phone, address'],
  ['POST', '/auth/login', 'Đăng nhập và nhận JWT', 'Công khai', 'Xác thực', 'email, password'],
  ['GET', '/auth/me', 'Lấy hồ sơ tài khoản hiện tại', 'Đã đăng nhập', 'Xác thực'],
  ['PUT', '/auth/me', 'Cập nhật hồ sơ', 'Đã đăng nhập', 'Xác thực', 'name, phone, address'],
  ['PUT', '/auth/password', 'Đổi mật khẩu', 'Đã đăng nhập', 'Xác thực', 'currentPassword, newPassword'],

  ['GET', '/cart', 'Xem giỏ hàng của mình', 'Đã đăng nhập', 'Giỏ hàng'],
  ['POST', '/cart', 'Thêm sản phẩm vào giỏ', 'Đã đăng nhập', 'Giỏ hàng', 'productId hoặc product_id, quantity'],
  ['PUT', '/cart/{id}', 'Cập nhật số lượng dòng giỏ hàng', 'Đã đăng nhập', 'Giỏ hàng', 'quantity'],
  ['DELETE', '/cart/{id}', 'Xóa dòng giỏ hàng', 'Đã đăng nhập', 'Giỏ hàng'],

  ['GET', '/addresses', 'Danh sách địa chỉ giao hàng của mình', 'Đã đăng nhập', 'Địa chỉ'],
  ['POST', '/addresses', 'Thêm địa chỉ giao hàng', 'Đã đăng nhập', 'Địa chỉ', 'recipient_name, phone, address_line, is_default'],
  ['PUT', '/addresses/{id}', 'Cập nhật địa chỉ giao hàng', 'Đã đăng nhập', 'Địa chỉ', 'recipient_name, phone, address_line, is_default'],
  ['DELETE', '/addresses/{id}', 'Xóa địa chỉ giao hàng', 'Đã đăng nhập', 'Địa chỉ'],

  ['POST', '/orders', 'Tạo đơn từ giỏ hàng', 'Đã đăng nhập', 'Đơn hàng', 'shippingName, shippingPhone, shippingAddress, paymentMethod, couponCode, note'],
  ['GET', '/orders/my', 'Lịch sử đơn hàng của mình', 'Đã đăng nhập', 'Đơn hàng'],
  ['GET', '/orders/{id}', 'Chi tiết đơn hàng của mình', 'Đã đăng nhập', 'Đơn hàng'],
  ['PUT', '/orders/{id}/cancel', 'Hủy đơn nếu trạng thái cho phép', 'Đã đăng nhập', 'Đơn hàng', 'note'],
  ['GET', '/orders/admin/all', 'Liệt kê đơn hàng (route tương thích cũ)', 'admin', 'Đơn hàng'],
  ['PUT', '/orders/admin/{id}/status', 'Đổi trạng thái đơn (route tương thích cũ)', 'admin', 'Đơn hàng', 'status, note'],
  ['DELETE', '/orders/admin/{id}', 'Từ chối xóa đơn để giữ lịch sử (409)', 'admin', 'Đơn hàng'],

  ['GET', '/products/admin/list', 'Danh sách sách trong trang quản trị', 'admin', 'Quản trị sách'],
  ['GET', '/products/admin/{id}', 'Chi tiết sách trong trang quản trị', 'admin', 'Quản trị sách'],
  ['POST', '/products', 'Tạo sách', 'admin', 'Quản trị sách', 'name, sku, price, stock, category_id, attributes, variants'],
  ['PUT', '/products/{id}', 'Cập nhật sách', 'admin', 'Quản trị sách', 'name, sku, price, stock, category_id, attributes, variants'],
  ['PUT', '/products/{id}/images', 'Thay danh sách ảnh sách', 'admin', 'Quản trị sách', 'images'],
  ['DELETE', '/products/{id}', 'Ngừng kinh doanh hoặc xóa sách chưa có giao dịch', 'admin', 'Quản trị sách'],

  ['GET', '/admin/stats', 'Thống kê nhanh', 'admin', 'Dashboard'],
  ['GET', '/admin/dashboard', 'Dữ liệu dashboard (period: day, month, year)', 'admin', 'Dashboard'],
  ['GET', '/admin/accounts', 'Tìm và lọc tài khoản', 'admin', 'Tài khoản'],
  ['POST', '/admin/accounts', 'Tạo tài khoản', 'admin', 'Tài khoản', 'name, email, password, role, permissions'],
  ['GET', '/admin/accounts/{id}', 'Chi tiết tài khoản', 'admin', 'Tài khoản'],
  ['PUT', '/admin/accounts/{id}', 'Cập nhật tài khoản', 'admin', 'Tài khoản', 'name, phone, address, role, account_status, work_status'],
  ['PATCH', '/admin/accounts/{id}/status', 'Khóa hoặc mở tài khoản', 'admin', 'Tài khoản', 'status'],
  ['POST', '/admin/accounts/{id}/reset-password', 'Tạo mật khẩu tạm', 'admin', 'Tài khoản'],
  ['GET', '/admin/staff', 'Danh sách nhân viên và quyền', 'admin', 'Nhân viên'],
  ['PUT', '/admin/staff/{id}/permissions', 'Cấp quyền nhân viên', 'admin', 'Nhân viên', 'permissions'],
  ['PATCH', '/admin/staff/{id}/work-status', 'Cập nhật trạng thái làm việc', 'admin', 'Nhân viên', 'work_status, staff_title'],
  ['GET', '/admin/users', 'Liệt kê tài khoản (route tương thích cũ)', 'admin', 'Tài khoản'],
  ['PUT', '/admin/users/{id}', 'Cập nhật tài khoản (route tương thích cũ)', 'admin', 'Tài khoản'],
  ['DELETE', '/admin/users/{id}', 'Khóa tài khoản (route tương thích cũ)', 'admin', 'Tài khoản'],
  ['GET', '/admin/categories', 'Danh sách danh mục quản trị', 'admin', 'Danh mục'],
  ['POST', '/admin/categories', 'Tạo danh mục', 'admin', 'Danh mục', 'name, slug, description, parent_id, sort_order, is_active'],
  ['PUT', '/admin/categories/{id}', 'Cập nhật danh mục', 'admin', 'Danh mục', 'name, slug, description, parent_id, sort_order, is_active'],
  ['DELETE', '/admin/categories/{id}', 'Xóa danh mục', 'admin', 'Danh mục'],
  ['PUT', '/admin/categories/{id}/products', 'Gán sách vào danh mục', 'admin', 'Danh mục', 'productIds'],

  ['GET', '/admin/orders', 'Tìm và lọc đơn hàng', 'admin', 'Đơn hàng'],
  ['GET', '/admin/orders/{id}', 'Chi tiết đơn quản trị', 'admin', 'Đơn hàng'],
  ['PUT', '/admin/orders/{id}/status', 'Cập nhật trạng thái đơn', 'admin', 'Đơn hàng', 'status, note'],
  ['PUT', '/admin/orders/{id}/assign', 'Phân công nhân viên xử lý đơn', 'admin', 'Đơn hàng', 'staffId'],
  ['PUT', '/admin/orders/{id}/payment', 'Cập nhật thanh toán', 'admin', 'Đơn hàng', 'payment_status, transaction_ref'],

  ['GET', '/admin/coupons', 'Danh sách mã giảm giá', 'admin', 'Khuyến mãi'],
  ['POST', '/admin/coupons', 'Tạo mã giảm giá', 'admin', 'Khuyến mãi', 'code, discount_type, discount_value, minimum_order, usage_limit'],
  ['PUT', '/admin/coupons/{id}', 'Cập nhật mã giảm giá', 'admin', 'Khuyến mãi', 'code, discount_type, discount_value, minimum_order, usage_limit'],
  ['DELETE', '/admin/coupons/{id}', 'Xóa mã giảm giá', 'admin', 'Khuyến mãi'],

  ['GET', '/admin/reviews', 'Danh sách đánh giá (status, reported)', 'admin', 'Đánh giá'],
  ['PUT', '/admin/reviews/{id}/moderate', 'Kiểm duyệt đánh giá', 'admin', 'Đánh giá', 'status, report_status, moderation_note'],
  ['PUT', '/admin/reviews/{id}/reply', 'Phản hồi đánh giá', 'admin', 'Đánh giá', 'admin_reply'],
  ['GET', '/admin/reports', 'Báo cáo theo ngày (from, to)', 'admin', 'Báo cáo'],

  ['GET', '/staff/dashboard', 'Dashboard nhân viên', 'staff', 'Nhân viên'],
  ['GET', '/staff/orders', 'Đơn được phân công (orders.view/manage)', 'staff', 'Đơn hàng'],
  ['GET', '/staff/orders/{id}', 'Chi tiết đơn được phân công', 'staff', 'Đơn hàng'],
  ['GET', '/staff/products', 'Danh sách sách theo quyền', 'staff', 'Sách'],
  ['GET', '/staff/products/{id}', 'Chi tiết sách theo quyền', 'staff', 'Sách'],
  ['POST', '/staff/products', 'Tạo sách (products.create/manage)', 'staff', 'Sách', 'name, slug, sku, price, stock'],
  ['PUT', '/staff/products/{id}', 'Sửa sách theo quyền products.*', 'staff', 'Sách', 'name, brand, category_id, description, price, images'],
  ['GET', '/staff/reviews', 'Danh sách đánh giá theo quyền', 'staff', 'Đánh giá'],
  ['POST', '/staff/reviews/{id}/report', 'Báo cáo đánh giá', 'staff', 'Đánh giá', 'report_reason'],
  ['PUT', '/staff/reviews/{id}/reply', 'Phản hồi đánh giá (reviews.reply)', 'staff', 'Đánh giá', 'admin_reply']
];

const paths = {};

for (const [method, route, summary, access, tag, bodyFields] of endpointRows) {
  const path = `/api${route}`;
  paths[path] ||= {};

  const operation = {
    tags: [tag],
    summary,
    description: bodyFields ? `Body JSON: ${bodyFields}.` : '',
    responses: {
      200: { description: 'Thành công' },
      400: { description: 'Body hoặc tham số không hợp lệ' },
      401: { description: 'Cần đăng nhập' },
      403: { description: 'Không đủ vai trò hoặc quyền' },
      500: { description: 'Lỗi máy chủ hoặc schema database' },
      503: { description: 'Database chưa kết nối' }
    },
    'x-access': access
  };

  const params = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);

  operation.parameters = [
    ...params.map((name) => ({
      name,
      in: 'path',
      required: true,
      schema: { type: 'string' }
    })),
    {
      name: 'query',
      in: 'query',
      required: false,
      description: 'Tùy chọn bộ lọc/phân trang; xem mô tả endpoint trong README.',
      schema: { type: 'string' }
    }
  ];

  if (bodyFields) {
    operation.requestBody = {
      required: true,
      content: {
        'application/json': {
          schema: { type: 'object', additionalProperties: true },
          example: Object.fromEntries(
            bodyFields.split(', ').map((field) => [field, ''])
          )
        }
      }
    };
  }

  if (access !== 'Công khai') {
    operation.security = [{ bearerAuth: [] }];
  }

  paths[path][method.toLowerCase()] = operation;
}

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'ThuDong Bookstore API',
    version: '1.0.0',
    description: 'Tài liệu và công cụ gọi thử API. Endpoint cần đăng nhập dùng JWT Bearer.'
  },
  servers: [{ url: '/', description: 'Máy chủ hiện tại' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    }
  },
  paths
};
