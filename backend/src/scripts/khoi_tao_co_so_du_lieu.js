require('dotenv').config();
const mysql = require('mysql2/promise');

const databaseName = process.env.DB_NAME || 'webbansach_node';
const quotedDatabaseName = `\`${databaseName.replace(/`/g, '``')}\``;

async function ensureColumn(connection, table, column, definition) {
  const [cols] = await connection.query(`SHOW COLUMNS FROM ${table}`);
  const set = new Set(cols.map((c) => c.Field));
  if (!set.has(column)) {
    await connection.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });
  await connection.query(`CREATE DATABASE IF NOT EXISTS ${quotedDatabaseName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.query(`USE ${quotedDatabaseName}`);

  const [tables] = await connection.query("SHOW TABLES LIKE 'products'");
  if (tables.length) {
    await ensureColumn(connection, 'products', 'sku', 'VARCHAR(80) NULL AFTER slug');
    await ensureColumn(connection, 'products', 'promo_price', 'DECIMAL(12,2) NULL AFTER original_price');
    await ensureColumn(connection, 'products', 'is_bestseller', 'BOOLEAN DEFAULT FALSE AFTER is_new');
    await ensureColumn(connection, 'products', 'cost_price', 'DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER price');
    await ensureColumn(connection, 'products', 'low_stock_threshold', 'INT UNSIGNED NOT NULL DEFAULT 10 AFTER stock');
    await ensureColumn(connection, 'products', 'brand_id', 'INT UNSIGNED NULL AFTER brand');

    await connection.query("UPDATE products SET sku=CONCAT('SKU', LPAD(id, 6, '0')) WHERE sku IS NULL OR sku=''");
    await connection.query('UPDATE products SET cost_price = ROUND(price * 0.65, 0) WHERE cost_price = 0 AND price > 0');
    await connection.query('ALTER TABLE products MODIFY sku VARCHAR(80) NOT NULL');
    try { await connection.query('ALTER TABLE products ADD UNIQUE KEY uq_products_sku (sku)'); } catch (error) { if (error.code !== 'ER_DUP_KEYNAME') throw error; }
  }

  // Users & Staff enhancements
  await ensureColumn(connection, 'users', 'account_status', "ENUM('active','locked','suspended') NOT NULL DEFAULT 'active' AFTER is_active");
  await ensureColumn(connection, 'users', 'work_status', "ENUM('working','on_leave','inactive') NOT NULL DEFAULT 'working' AFTER account_status");
  await ensureColumn(connection, 'users', 'staff_title', 'VARCHAR(100) NULL AFTER work_status');
  await ensureColumn(connection, 'users', 'must_change_password', 'BOOLEAN NOT NULL DEFAULT FALSE AFTER staff_title');
  await ensureColumn(connection, 'users', 'last_login_at', 'DATETIME NULL AFTER must_change_password');
  await connection.query("UPDATE users SET account_status = IF(is_active, 'active', 'locked') WHERE account_status IS NULL");

  // Categories enhancements
  await ensureColumn(connection, 'categories', 'parent_id', 'INT UNSIGNED NULL AFTER id');
  await ensureColumn(connection, 'categories', 'sort_order', 'INT NOT NULL DEFAULT 0 AFTER description');
  await ensureColumn(connection, 'categories', 'is_active', 'BOOLEAN NOT NULL DEFAULT TRUE AFTER sort_order');

  // Orders enhancements
  await ensureColumn(connection, 'orders', 'assigned_staff_id', 'INT UNSIGNED NULL AFTER user_id');
  await ensureColumn(connection, 'orders', 'prep_status', "ENUM('none','preparing','packed','ready_to_ship') NOT NULL DEFAULT 'none' AFTER status");
  await ensureColumn(connection, 'orders', 'staff_note', 'TEXT NULL AFTER note');
  await ensureColumn(connection, 'orders', 'return_status', "ENUM('none','requested','approved','rejected','completed') NOT NULL DEFAULT 'none' AFTER prep_status");
  await ensureColumn(connection, 'orders', 'return_reason', 'TEXT NULL AFTER return_status');
  await ensureColumn(connection, 'orders', 'refund_status', "ENUM('none','pending','approved','rejected','refunded') NOT NULL DEFAULT 'none' AFTER return_reason");
  await ensureColumn(connection, 'orders', 'refund_amount', 'DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER refund_status');

  // Coupons enhancements
  await ensureColumn(connection, 'coupons', 'name', 'VARCHAR(150) NULL AFTER code');
  await ensureColumn(connection, 'coupons', 'description', 'TEXT NULL AFTER name');
  await ensureColumn(connection, 'coupons', 'max_discount', 'DECIMAL(12,2) NULL AFTER minimum_order');
  await ensureColumn(connection, 'coupons', 'applicable_category_id', 'INT UNSIGNED NULL AFTER max_discount');

  // Reviews enhancements
  await ensureColumn(connection, 'reviews', 'status', "ENUM('pending','approved','hidden') NOT NULL DEFAULT 'approved' AFTER comment");
  await ensureColumn(connection, 'reviews', 'is_reported', 'BOOLEAN NOT NULL DEFAULT FALSE AFTER status');
  await ensureColumn(connection, 'reviews', 'report_reason', 'TEXT NULL AFTER is_reported');
  await ensureColumn(connection, 'reviews', 'report_status', "ENUM('none','pending','resolved','dismissed') NOT NULL DEFAULT 'none' AFTER report_reason");
  await ensureColumn(connection, 'reviews', 'moderation_note', 'TEXT NULL AFTER report_status');
  await ensureColumn(connection, 'reviews', 'admin_reply', 'TEXT NULL AFTER moderation_note');
  await ensureColumn(connection, 'reviews', 'replied_by', 'INT UNSIGNED NULL AFTER admin_reply');
  await ensureColumn(connection, 'reviews', 'replied_at', 'DATETIME NULL AFTER replied_by');

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.product_attributes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id INT UNSIGNED NOT NULL,
    attribute_name VARCHAR(100) NOT NULL,
    attribute_value VARCHAR(255) NOT NULL,
    CONSTRAINT fk_attributes_product FOREIGN KEY (product_id) REFERENCES ${quotedDatabaseName}.products(id) ON DELETE CASCADE
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.product_variants (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id INT UNSIGNED NOT NULL,
    sku VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(12,2) NOT NULL CHECK (price > 0),
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES ${quotedDatabaseName}.products(id) ON DELETE CASCADE
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.order_status_history (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    from_status ENUM('pending','confirmed','shipping','completed','cancelled') NULL,
    to_status ENUM('pending','confirmed','shipping','completed','cancelled') NOT NULL,
    changed_by INT UNSIGNED NULL,
    note VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_order_history_order FOREIGN KEY (order_id) REFERENCES ${quotedDatabaseName}.orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_history_user FOREIGN KEY (changed_by) REFERENCES ${quotedDatabaseName}.users(id) ON DELETE SET NULL,
    INDEX idx_order_history_order_created (order_id, created_at)
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.user_permissions (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    permission_key VARCHAR(80) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_permission (user_id, permission_key),
    CONSTRAINT fk_user_perm_user FOREIGN KEY (user_id) REFERENCES ${quotedDatabaseName}.users(id) ON DELETE CASCADE
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.login_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NULL,
    email VARCHAR(150) NOT NULL,
    ip_address VARCHAR(64),
    user_agent VARCHAR(255),
    status ENUM('success','failed') NOT NULL DEFAULT 'success',
    note VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_login_logs_user FOREIGN KEY (user_id) REFERENCES ${quotedDatabaseName}.users(id) ON DELETE SET NULL,
    INDEX idx_login_logs_user (user_id, created_at)
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.brands (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    slug VARCHAR(140) NOT NULL UNIQUE,
    description TEXT,
    logo_url VARCHAR(500),
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.inventory_transactions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slip_code VARCHAR(60) NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    type ENUM('import','export','adjustment','stocktake','order','cancel') NOT NULL,
    quantity_change INT NOT NULL,
    stock_before INT NOT NULL,
    stock_after INT NOT NULL,
    unit_cost DECIMAL(12,2) NULL,
    note TEXT,
    created_by INT UNSIGNED NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inv_product FOREIGN KEY (product_id) REFERENCES ${quotedDatabaseName}.products(id) ON DELETE CASCADE,
    CONSTRAINT fk_inv_user FOREIGN KEY (created_by) REFERENCES ${quotedDatabaseName}.users(id) ON DELETE SET NULL,
    INDEX idx_inv_product_created (product_id, created_at)
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.banners (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    subtitle VARCHAR(300),
    image_url VARCHAR(500) NOT NULL,
    link_url VARCHAR(500),
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.site_contents (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    section_key VARCHAR(80) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    content LONGTEXT,
    metadata JSON NULL,
    updated_by INT UNSIGNED NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_site_content_user FOREIGN KEY (updated_by) REFERENCES ${quotedDatabaseName}.users(id) ON DELETE SET NULL
  )`);

  await connection.query(`CREATE TABLE IF NOT EXISTS ${quotedDatabaseName}.support_tickets (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NULL,
    order_id INT UNSIGNED NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(30),
    category ENUM('inquiry','return_guide','complaint','feedback','other') NOT NULL DEFAULT 'inquiry',
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    staff_reply TEXT NULL,
    status ENUM('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
    assigned_staff_id INT UNSIGNED NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_ticket_user FOREIGN KEY (user_id) REFERENCES ${quotedDatabaseName}.users(id) ON DELETE SET NULL,
    CONSTRAINT fk_ticket_order FOREIGN KEY (order_id) REFERENCES ${quotedDatabaseName}.orders(id) ON DELETE SET NULL,
    CONSTRAINT fk_ticket_staff FOREIGN KEY (assigned_staff_id) REFERENCES ${quotedDatabaseName}.users(id) ON DELETE SET NULL
  )`);

  // Seed default site_contents if empty
  const defaultContents = [
    ['home', 'Trang chủ', 'Khám phá kho sách chọn lọc tại Pinkly Book Store với ưu đãi mỗi ngày.', JSON.stringify({ heroTitle: 'Pinkly Book Store', heroSubtitle: 'Tri thức mỗi ngày, giao nhanh toàn quốc', featuredTitle: 'Sách nổi bật' })],
    ['about', 'Giới thiệu', 'Pinkly Book Store là nhà sách trực tuyến cung cấp sách văn học, kinh doanh, kỹ năng sống, thiếu nhi và ngoại ngữ chính hãng.', JSON.stringify({})],
    ['purchase_policy', 'Chính sách mua hàng', 'Hỗ trợ đổi trả trong 7 ngày nếu sách lỗi in ấn hoặc hư hỏng trong quá trình vận chuyển. Hỗ trợ thanh toán COD, chuyển khoản và thẻ.', JSON.stringify({})],
    ['shipping_policy', 'Chính sách vận chuyển', 'Miễn phí vận chuyển cho đơn hàng từ 500.000đ. Đơn hàng dưới 500.000đ phí đồng giá 30.000đ toàn quốc. Thời gian giao hàng 2-4 ngày làm việc.', JSON.stringify({})],
    ['contact', 'Thông tin liên hệ', 'Hotline: 1900 6868 | Email: support@pinklybook.vn | Địa chỉ: 123 Nguyễn Huệ, Quận 1, TP.HCM | Giờ làm việc: 08:00 - 21:00', JSON.stringify({ phone: '1900 6868', email: 'support@pinklybook.vn', address: '123 Nguyễn Huệ, Quận 1, TP.HCM', hours: '08:00 - 21:00' })],
    ['announcement', 'Thông báo hệ thống', 'Chào mừng bạn đến với Pinkly Book Store! Nhập mã WELCOME10 để được giảm 10% cho đơn từ 100.000đ.', JSON.stringify({ isActive: true })]
  ];
  for (const [key, title, content, metadata] of defaultContents) {
    await connection.execute(
      'INSERT IGNORE INTO site_contents (section_key, title, content, metadata) VALUES (?, ?, ?, ?)',
      [key, title, content, metadata]
    );
  }

  // Seed default banner if empty
  const [bannerCount] = await connection.query('SELECT COUNT(*) cnt FROM banners');
  if (bannerCount[0].cnt === 0) {
    await connection.execute(
      'INSERT INTO banners (title, subtitle, image_url, link_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      ['Tuần lễ Sách Hay 2026', 'Giảm đến 30% cho các đầu sách kỹ năng & văn học', 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=1200', '/shop', 1, true]
    );
  }

  // Sync brands from existing products if brands table is empty
  const [brandCount] = await connection.query('SELECT COUNT(*) cnt FROM brands');
  if (brandCount[0].cnt === 0) {
    const [prodBrands] = await connection.query("SELECT DISTINCT brand FROM products WHERE brand IS NOT NULL AND brand <> ''");
    let order = 1;
    for (const row of prodBrands) {
      const slug = row.brand.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `brand-${order}`;
      await connection.execute('INSERT IGNORE INTO brands (name, slug, sort_order, is_active) VALUES (?, ?, ?, TRUE)', [row.brand, slug, order++]);
    }
  }

  await connection.end();
  console.log('Database sẵn sàng.');
})().catch((error) => {
  console.error(`Database setup thất bại: ${error.code || error.message}`);
  process.exitCode = 1;
});
