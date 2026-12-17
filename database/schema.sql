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
  trang_thai_tai_khoan ENUM('active','locked','disabled') NOT NULL DEFAULT 'active',
  trang_thai_lam_viec ENUM('active','inactive','on_leave') DEFAULT 'active',
  chuc_danh VARCHAR(100),
  bat_buoc_doi_mat_khau BOOLEAN NOT NULL DEFAULT FALSE,
  lan_dang_nhap_cuoi DATETIME NULL,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS phan_quyen_nguoi_dung (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL,
  ma_quyen VARCHAR(100) NOT NULL,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_quyen_nguoi_dung (ma_nguoi_dung, ma_quyen),
  CONSTRAINT fk_quyen_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS nhat_ky_dang_nhap (
  ma BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NULL,
  email VARCHAR(150) NOT NULL,
  dia_chi_ip VARCHAR(45),
  trinh_duyet_nguoi_dung VARCHAR(500),
  trang_thai ENUM('success','failed') NOT NULL,
  ghi_chu VARCHAR(255),
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_email_time (email, trang_thai, thoi_gian_tao),
  CONSTRAINT fk_nhat_ky_dang_nhap_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS dia_chi (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL,
  ten_nguoi_nhan VARCHAR(100) NOT NULL,
  so_dien_thoai VARCHAR(20) NOT NULL,
  dia_chi_chi_tiet TEXT NOT NULL,
  mac_dinh BOOLEAN NOT NULL DEFAULT FALSE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_dia_chi_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS danh_muc (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(100) NOT NULL UNIQUE,
  duong_dan VARCHAR(120) NOT NULL UNIQUE,
  mo_ta TEXT,
  ma_danh_muc_cha INT UNSIGNED NULL,
  thu_tu_hien_thi INT NOT NULL DEFAULT 0,
  dang_hoat_dong BOOLEAN NOT NULL DEFAULT TRUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_danh_muc_cha FOREIGN KEY (ma_danh_muc_cha) REFERENCES danh_muc(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS san_pham (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_danh_muc INT UNSIGNED NULL,
  ten VARCHAR(180) NOT NULL,
  duong_dan VARCHAR(200) NOT NULL UNIQUE,
  ma_sku VARCHAR(80) NOT NULL UNIQUE,
  thuong_hieu VARCHAR(100),
  mo_ta TEXT,
  gia_ban DECIMAL(12,2) NOT NULL,
  gia_niem_yet DECIMAL(12,2),
  gia_khuyen_mai DECIMAL(12,2),
  ton_kho INT UNSIGNED NOT NULL DEFAULT 0,
  danh_sach_hinh_anh JSON NULL,
  dang_hoat_dong BOOLEAN NOT NULL DEFAULT TRUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_san_pham_danh_muc FOREIGN KEY (ma_danh_muc) REFERENCES danh_muc(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS gio_hang (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL UNIQUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  thoi_gian_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_gio_hang_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chi_tiet_gio_hang (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_gio_hang INT UNSIGNED NOT NULL,
  ma_san_pham INT UNSIGNED NOT NULL,
  so_luong INT UNSIGNED NOT NULL DEFAULT 1,
  UNIQUE KEY uq_gio_hang_san_pham (ma_gio_hang, ma_san_pham),
  CONSTRAINT fk_chi_tiet_gio_hang FOREIGN KEY (ma_gio_hang) REFERENCES gio_hang(ma) ON DELETE CASCADE,
  CONSTRAINT fk_chi_tiet_gio_hang_san_pham FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS yeu_thich (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL,
  ma_san_pham INT UNSIGNED NOT NULL,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_yeu_thich_nguoi_dung_san_pham (ma_nguoi_dung, ma_san_pham),
  CONSTRAINT fk_yeu_thich_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE CASCADE,
  CONSTRAINT fk_yeu_thich_san_pham FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ma_giam_gia (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_khuyen_mai VARCHAR(50) NOT NULL UNIQUE,
  loai_giam_gia ENUM('percent','fixed') NOT NULL,
  gia_tri_giam DECIMAL(12,2) NOT NULL,
  don_hang_toi_thieu DECIMAL(12,2) NOT NULL DEFAULT 0,
  giam_toi_da DECIMAL(12,2) NULL,
  gioi_han_su_dung INT UNSIGNED NULL,
  so_lan_da_dung INT UNSIGNED NOT NULL DEFAULT 0,
  bat_dau_luc DATETIME NULL,
  ket_thuc_luc DATETIME NULL,
  ma_danh_muc_ap_dung INT UNSIGNED NULL,
  dang_hoat_dong BOOLEAN NOT NULL DEFAULT TRUE,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ma_giam_gia_danh_muc FOREIGN KEY (ma_danh_muc_ap_dung) REFERENCES danh_muc(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS don_hang (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL,
  ma_khuyen_mai_id INT UNSIGNED NULL,
  ma_nhan_vien_phu_trach INT UNSIGNED NULL,
  ten_nguoi_nhan VARCHAR(100) NOT NULL,
  sdt_nguoi_nhan VARCHAR(20) NOT NULL,
  dia_chi_giao_hang TEXT NOT NULL,
  tam_tinh DECIMAL(12,2) NOT NULL,
  tien_giam DECIMAL(12,2) NOT NULL DEFAULT 0,
  phi_van_chuyen DECIMAL(12,2) NOT NULL DEFAULT 0,
  tong_tien DECIMAL(12,2) NOT NULL,
  phuong_thuc_thanh_toan ENUM('cod','bank_transfer','card') NOT NULL DEFAULT 'cod',
  trang_thai ENUM('pending','confirmed','shipping','completed','cancelled') NOT NULL DEFAULT 'pending',
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_don_hang_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma),
  CONSTRAINT fk_don_hang_khuyen_mai FOREIGN KEY (ma_khuyen_mai_id) REFERENCES ma_giam_gia(ma) ON DELETE SET NULL,
  CONSTRAINT fk_don_hang_nhan_vien FOREIGN KEY (ma_nhan_vien_phu_trach) REFERENCES nguoi_dung(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS chi_tiet_don_hang (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_don_hang INT UNSIGNED NOT NULL,
  ma_san_pham INT UNSIGNED NULL,
  ten_san_pham VARCHAR(180) NOT NULL,
  gia_ban DECIMAL(12,2) NOT NULL,
  so_luong INT UNSIGNED NOT NULL,
  CONSTRAINT fk_chi_tiet_don_hang FOREIGN KEY (ma_don_hang) REFERENCES don_hang(ma) ON DELETE CASCADE,
  CONSTRAINT fk_chi_tiet_don_hang_san_pham FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS lich_su_trang_thai_don (
  ma BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_don_hang INT UNSIGNED NOT NULL,
  trang_thai_truoc ENUM('pending','confirmed','shipping','completed','cancelled') NULL,
  trang_thai_sau ENUM('pending','confirmed','shipping','completed','cancelled') NOT NULL,
  nguoi_thay_doi INT UNSIGNED NULL,
  ghi_chu VARCHAR(500),
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lich_su_don_hang FOREIGN KEY (ma_don_hang) REFERENCES don_hang(ma) ON DELETE CASCADE,
  CONSTRAINT fk_lich_su_nguoi_dung FOREIGN KEY (nguoi_thay_doi) REFERENCES nguoi_dung(ma) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS thanh_toan (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_don_hang INT UNSIGNED NOT NULL,
  phuong_thuc ENUM('cod','bank_transfer','card') NOT NULL,
  so_tien DECIMAL(12,2) NOT NULL,
  trang_thai ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  ma_giao_dich VARCHAR(150),
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_thanh_toan_don_hang FOREIGN KEY (ma_don_hang) REFERENCES don_hang(ma) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS danh_gia (
  ma INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung INT UNSIGNED NOT NULL,
  ma_san_pham INT UNSIGNED NOT NULL,
  ma_don_hang INT UNSIGNED NOT NULL,
  diem_danh_gia TINYINT UNSIGNED NOT NULL,
  binh_luan TEXT,
  trang_thai ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved',
  da_bao_cao BOOLEAN NOT NULL DEFAULT FALSE,
  ly_do_bao_cao VARCHAR(500),
  trang_thai_bao_cao ENUM('pending','resolved','rejected') NULL,
  ghi_chu_kiem_duyet TEXT,
  phan_hoi_quan_tri TEXT,
  nguoi_phan_hoi INT UNSIGNED NULL,
  thoi_gian_phan_hoi DATETIME NULL,
  thoi_gian_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_danh_gia_don_san_pham (ma_don_hang, ma_san_pham),
  CONSTRAINT fk_danh_gia_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung(ma) ON DELETE CASCADE,
  CONSTRAINT fk_danh_gia_san_pham FOREIGN KEY (ma_san_pham) REFERENCES san_pham(ma) ON DELETE CASCADE,
  CONSTRAINT fk_danh_gia_don_hang FOREIGN KEY (ma_don_hang) REFERENCES don_hang(ma) ON DELETE CASCADE,
  CONSTRAINT fk_danh_gia_nguoi_phan_hoi FOREIGN KEY (nguoi_phan_hoi) REFERENCES nguoi_dung(ma) ON DELETE SET NULL
);
