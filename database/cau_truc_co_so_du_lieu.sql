CREATE DATABASE IF NOT EXISTS cua_hang_sach CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cua_hang_sach;

CREATE TABLE IF NOT EXISTS nguoi_dung (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  mat_khau_ma_hoa VARCHAR(255) NOT NULL,
  so_dien_thoai VARCHAR(20),
  dia_chi TEXT,
  vai_tro ENUM('admin','staff','customer') NOT NULL DEFAULT 'customer',
  dang_hoat_dong BOOLEAN NOT NULL DEFAULT TRUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS danh_muc (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(100) NOT NULL UNIQUE,
  duong_dan VARCHAR(120) NOT NULL UNIQUE,
  mo_ta TEXT,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS san_pham (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_danh_muc INT UNSIGNED,
  ten VARCHAR(180) NOT NULL,
  duong_dan VARCHAR(200) NOT NULL UNIQUE,
  ma_sku VARCHAR(80) NOT NULL UNIQUE,
  thuong_hieu VARCHAR(100),
  mo_ta TEXT,
  gia_ban DECIMAL(12,2) NOT NULL CHECK (gia_ban >= 0),
  gia_niem_yet DECIMAL(12,2),
  gia_khuyen_mai DECIMAL(12,2),
  ton_kho INT UNSIGNED NOT NULL DEFAULT 0,
  so_luong_da_ban INT UNSIGNED NOT NULL DEFAULT 0,
  noi_bat BOOLEAN DEFAULT FALSE,
  hang_moi BOOLEAN DEFAULT TRUE,
  ban_chay BOOLEAN DEFAULT FALSE,
  dang_hoat_dong BOOLEAN DEFAULT TRUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (ma_danh_muc) REFERENCES danh_muc(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS hinh_anh_san_pham (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_san_pham INT UNSIGNED NOT NULL,
  duong_dan_hinh_anh VARCHAR(500) NOT NULL,
  anh_chinh BOOLEAN DEFAULT FALSE,
  thu_tu_hien_thi INT UNSIGNED DEFAULT 0,
  CONSTRAINT fk_images_product FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS gio_hang (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL UNIQUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_carts_user FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chi_tiet_gio_hang (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_gio_hang INT UNSIGNED NOT NULL,
  ma_san_pham INT UNSIGNED NOT NULL,
  so_luong INT UNSIGNED NOT NULL DEFAULT 1,
  UNIQUE KEY uq_cart_product (ma_gio_hang, ma_san_pham),
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (ma_gio_hang) REFERENCES gio_hang(ma) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_product FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ma_giam_gia (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_khuyen_mai VARCHAR(50) NOT NULL UNIQUE,
  loai_giam_gia ENUM('percent','fixed') NOT NULL,
  gia_tri_giam DECIMAL(12,2) NOT NULL,
  don_hang_toi_thieu DECIMAL(12,2) DEFAULT 0,
  gioi_han_su_dung INT UNSIGNED,
  so_lan_da_dung INT UNSIGNED DEFAULT 0,
  bat_dau_luc DATETIME,
  ket_thuc_luc DATETIME,
  dang_hoat_dong BOOLEAN DEFAULT TRUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS don_hang (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL,
  ma_khuyen_mai_id INT UNSIGNED,
  ten_nguoi_nhan VARCHAR(100) NOT NULL,
  sdt_nguoi_nhan VARCHAR(20) NOT NULL,
  dia_chi_giao_hang TEXT NOT NULL,
  ghi_chu TEXT,
  tam_tinh DECIMAL(12,2) NOT NULL,
  tien_giam DECIMAL(12,2) NOT NULL DEFAULT 0,
  phi_van_chuyen DECIMAL(12,2) NOT NULL DEFAULT 0,
  tong_tien DECIMAL(12,2) NOT NULL,
  phuong_thuc_thanh_toan ENUM('cod','bank_transfer','card') NOT NULL DEFAULT 'cod',
  trang_thai ENUM('pending','confirmed','shipping','completed','cancelled') NOT NULL DEFAULT 'pending',
  khoa_chong_lap VARCHAR(100) NULL,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_orders_user_idempotency (ma_nguoi_dung, khoa_chong_lap),
  CONSTRAINT fk_orders_user FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma),
  CONSTRAINT fk_orders_coupon FOREIGN KEY (ma_khuyen_mai_id) REFERENCES ma_giam_gia(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS lich_su_trang_thai_don (
  ma BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_don_hang INT UNSIGNED NOT NULL,
  trang_thai_truoc ENUM('pending','confirmed','shipping','completed','cancelled') NULL,
  trang_thai_sau ENUM('pending','confirmed','shipping','completed','cancelled') NOT NULL,
  nguoi_thay_doi INT UNSIGNED NULL,
  ghi_chu VARCHAR(500),
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_history_order FOREIGN KEY (ma_don_hang) REFERENCES don_hang(ma) ON DELETE CASCADE,
  CONSTRAINT fk_order_history_user FOREIGN KEY (nguoi_thay_doi) REFERENCES nguoi_dung(ma) ON DELETE SET NULL,
  INDEX idx_order_history_order_created (ma_don_hang, thoi_gian_tao)
);

CREATE TABLE IF NOT EXISTS chi_tiet_don_hang (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_don_hang INT UNSIGNED NOT NULL,
  ma_san_pham INT UNSIGNED,
  product_name VARCHAR(180) NOT NULL,
  gia_ban DECIMAL(12,2) NOT NULL,
  so_luong INT UNSIGNED NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (ma_don_hang) REFERENCES don_hang(ma) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS thanh_toan (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_don_hang INT UNSIGNED NOT NULL,
  phuong_thuc ENUM('cod','bank_transfer','card') NOT NULL,
  so_tien DECIMAL(12,2) NOT NULL,
  trang_thai ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  ma_giao_dich VARCHAR(150),
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_order FOREIGN KEY (ma_don_hang) REFERENCES don_hang(ma) ON DELETE CASCADE
);

-- Role và chức năng mở rộng
ALTER TABLE nguoi_dung MODIFY vai_tro ENUM('admin','staff','customer') NOT NULL DEFAULT 'customer';

CREATE TABLE IF NOT EXISTS dia_chi (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL,
  ten_nguoi_nhan VARCHAR(100) NOT NULL,
  so_dien_thoai VARCHAR(20) NOT NULL,
  dia_chi_chi_tiet TEXT NOT NULL,
  is_default BOOLEAN DEFAULT FALSE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_addresses_user FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS danh_gia (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL,
  ma_san_pham INT UNSIGNED NOT NULL,
  ma_don_hang INT UNSIGNED NOT NULL,
  diem_danh_gia TINYINT UNSIGNED NOT NULL CHECK (diem_danh_gia BETWEEN 1 AND 5),
  binh_luan TEXT,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_review_order_product (ma_don_hang, ma_san_pham),
  CONSTRAINT fk_reviews_user FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_product FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_order FOREIGN KEY (ma_don_hang) REFERENCES don_hang(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS nhat_ky_hoat_dong (
  ma BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED,
  hanh_dong VARCHAR(100) NOT NULL,
  loai_doi_tuong VARCHAR(50),
  ma_doi_tuong INT UNSIGNED,
  chi_tiet TEXT,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_activity_user FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS thuoc_tinh_san_pham (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_san_pham INT UNSIGNED NOT NULL,
  ten_thuoc_tinh VARCHAR(100) NOT NULL,
  gia_tri_thuoc_tinh VARCHAR(255) NOT NULL,
  CONSTRAINT fk_attributes_product FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS bien_the_san_pham (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_san_pham INT UNSIGNED NOT NULL,
  ma_sku VARCHAR(80) NOT NULL UNIQUE,
  ten VARCHAR(150) NOT NULL,
  gia_ban DECIMAL(12,2) NOT NULL CHECK (gia_ban > 0),
  ton_kho INT UNSIGNED NOT NULL DEFAULT 0,
  dang_hoat_dong BOOLEAN DEFAULT TRUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_variants_product FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE CASCADE
);

INSERT IGNORE INTO danh_muc (ten, duong_dan, mo_ta) VALUES
('Tiểu thuyết', 'tieu-thuyet', 'Những tựa truyện hấp dẫn'),
('Kinh doanh', 'kinh-doanh', 'Sách phát triển bản thân và kinh doanh'),
('Kỹ năng sống', 'ky-nang-song', 'Góc tri thức và thói quen tốt'),
('Thiếu nhi', 'thieu-nhi', 'Sách dành cho trẻ em'),
('Ngoại ngữ', 'ngoai-ngu', 'Tài liệu học ngôn ngữ');

INSERT IGNORE INTO san_pham (ma, ma_danh_muc, ten, duong_dan, ma_sku, thuong_hieu, mo_ta, gia_ban, gia_niem_yet, ton_kho, so_luong_da_ban, noi_bat, hang_moi) VALUES
(1, 1, 'Nhà Giả Kim', 'nha-gia-kim', 'SKU001', 'NXB Hội Nhà Văn', 'Cuốn tiểu thuyết triết lý được yêu thích nhất của Paulo Coelho.', 79000, 89000, 48, 320, TRUE, FALSE),
(2, 2, 'Dám Bị Ghét', 'dam-bi-ghet', 'SKU002', 'NXB Thế Giới', 'Cuốn sách về tự do, hạnh phúc và tâm lý học Adler.', 128000, 150000, 35, 240, TRUE, TRUE),
(3, 3, 'Atomic Habits', 'atomic-habits', 'SKU003', 'NXB Tổng Hợp', 'Cách thức xây dựng thói quen nhỏ để tạo ra kết quả lớn.', 145000, 180000, 42, 410, TRUE, TRUE),
(4, 1, 'Tuổi Trẻ Đáng Giá Bao Nhiêu', 'tuoi-tre-dang-gia-bao-nhieu', 'SKU004', 'NXB Trẻ', 'Hành trang cho tuổi trẻ về việc sống có mục đích.', 85000, 95000, 25, 190, FALSE, TRUE),
(5, 4, 'Dế Mèn Phiêu Lưu Ký', 'de-men-phieu-luu-ky', 'SKU005', 'NXB Kim Đồng', 'Tác phẩm kinh điển dành cho thiếu nhi.', 69000, 79000, 60, 280, TRUE, FALSE),
(6, 5, 'English Grammar in Use', 'english-grammar-in-use', 'SKU006', 'Cambridge', 'Sách ngữ pháp tiếng Anh nổi tiếng toàn cầu.', 210000, 230000, 18, 130, FALSE, TRUE);

INSERT IGNORE INTO hinh_anh_san_pham (ma_san_pham, duong_dan_hinh_anh, anh_chinh, thu_tu_hien_thi) VALUES
(1, 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600', TRUE, 1),
(2, 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=600', TRUE, 1),
(3, 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=600', TRUE, 1),
(4, 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600', TRUE, 1),
(5, 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=600', TRUE, 1),
(6, 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=600', TRUE, 1);

INSERT IGNORE INTO ma_giam_gia (ma_khuyen_mai, loai_giam_gia, gia_tri_giam, don_hang_toi_thieu, gioi_han_su_dung, bat_dau_luc, ket_thuc_luc, dang_hoat_dong) VALUES
('WELCOME10', 'percent', 10, 100000, 1000, NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), TRUE),
('BOOK50000', 'fixed', 50000, 300000, 500, NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), TRUE);
