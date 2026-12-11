/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19  Distrib 10.11.19-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: cua_hang_sach
-- ------------------------------------------------------
-- Server version	10.11.19-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `cua_hang_sach`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `cua_hang_sach` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `cua_hang_sach`;

--
-- Table structure for table `bang_quang_cao`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `bang_quang_cao` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `tieu_de` varchar(200) NOT NULL,
  `phu_de` varchar(300) DEFAULT NULL,
  `duong_dan_hinh_anh` varchar(500) NOT NULL,
  `duong_dan_lien_ket` varchar(500) DEFAULT NULL,
  `thu_tu_hien_thi` int(11) NOT NULL DEFAULT 0,
  `dang_hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `bien_dong_kho`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `bien_dong_kho` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_phieu_kho` varchar(60) NOT NULL,
  `ma_san_pham` int(10) unsigned NOT NULL,
  `loai_giao_dich` enum('import','export','adjustment','stocktake','order','cancel') NOT NULL,
  `thay_doi_so_luong` int(11) NOT NULL,
  `ton_kho_truoc` int(11) NOT NULL,
  `ton_kho_sau` int(11) NOT NULL,
  `gia_von_don_vi` decimal(12,2) DEFAULT NULL,
  `ghi_chu` text DEFAULT NULL,
  `nguoi_tao` int(10) unsigned DEFAULT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  KEY `fk_inv_user` (`nguoi_tao`),
  KEY `idx_inv_product_created` (`ma_san_pham`,`thoi_gian_tao`),
  KEY `idx_bien_dong_tao` (`thoi_gian_tao`),
  CONSTRAINT `fk_inv_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_inv_user` FOREIGN KEY (`nguoi_tao`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `bien_the_san_pham`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `bien_the_san_pham` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_san_pham` int(10) unsigned NOT NULL,
  `ma_sku` varchar(80) NOT NULL,
  `ten` varchar(150) NOT NULL,
  `gia_ban` decimal(12,2) NOT NULL CHECK (`gia_ban` > 0),
  `ton_kho` int(10) unsigned NOT NULL DEFAULT 0,
  `dang_hoat_dong` tinyint(1) DEFAULT 1,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `sku` (`ma_sku`),
  KEY `fk_variants_product` (`ma_san_pham`),
  CONSTRAINT `fk_variants_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `chi_tiet_don_hang`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `chi_tiet_don_hang` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_don_hang` int(10) unsigned NOT NULL,
  `ma_san_pham` int(10) unsigned DEFAULT NULL,
  `ten_san_pham` varchar(180) NOT NULL,
  `gia_ban` decimal(12,2) NOT NULL,
  `so_luong` int(10) unsigned NOT NULL,
  PRIMARY KEY (`ma`),
  KEY `fk_order_items_order` (`ma_don_hang`),
  KEY `fk_order_items_product` (`ma_san_pham`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `chi_tiet_gio_hang`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `chi_tiet_gio_hang` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_gio_hang` int(10) unsigned NOT NULL,
  `ma_san_pham` int(10) unsigned NOT NULL,
  `so_luong` int(10) unsigned NOT NULL DEFAULT 1,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_cart_product` (`ma_gio_hang`,`ma_san_pham`),
  KEY `fk_cart_items_product` (`ma_san_pham`),
  CONSTRAINT `fk_cart_items_cart` FOREIGN KEY (`ma_gio_hang`) REFERENCES `gio_hang` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_cart_items_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `danh_gia`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `danh_gia` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned NOT NULL,
  `ma_san_pham` int(10) unsigned NOT NULL,
  `ma_don_hang` int(10) unsigned NOT NULL,
  `diem_danh_gia` tinyint(3) unsigned NOT NULL CHECK (`diem_danh_gia` between 1 and 5),
  `binh_luan` text DEFAULT NULL,
  `trang_thai` enum('pending','approved','hidden') NOT NULL DEFAULT 'approved',
  `da_bao_cao` tinyint(1) NOT NULL DEFAULT 0,
  `ly_do_bao_cao` text DEFAULT NULL,
  `trang_thai_bao_cao` enum('none','pending','resolved','dismissed') NOT NULL DEFAULT 'none',
  `ghi_chu_kiem_duyet` text DEFAULT NULL,
  `phan_hoi_quan_tri` text DEFAULT NULL,
  `nguoi_phan_hoi` int(10) unsigned DEFAULT NULL,
  `thoi_gian_phan_hoi` datetime DEFAULT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_review_order_product` (`ma_don_hang`,`ma_san_pham`),
  KEY `fk_reviews_user` (`ma_nguoi_dung`),
  KEY `idx_danh_gia_san_pham_trang_thai_tao` (`ma_san_pham`,`trang_thai`,`thoi_gian_tao`),
  CONSTRAINT `fk_reviews_order` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `danh_muc`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `danh_muc` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_danh_muc_cha` int(10) unsigned DEFAULT NULL,
  `ten` varchar(100) NOT NULL,
  `duong_dan` varchar(120) NOT NULL,
  `mo_ta` text DEFAULT NULL,
  `thu_tu_hien_thi` int(11) NOT NULL DEFAULT 0,
  `dang_hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `name` (`ten`),
  UNIQUE KEY `slug` (`duong_dan`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `dia_chi`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `dia_chi` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned NOT NULL,
  `ten_nguoi_nhan` varchar(100) NOT NULL,
  `so_dien_thoai` varchar(20) NOT NULL,
  `dia_chi_chi_tiet` text NOT NULL,
  `mac_dinh` tinyint(1) DEFAULT 0,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  `ma_nguoi_dung_dia_chi_mac_dinh` int(10) unsigned GENERATED ALWAYS AS (case when `mac_dinh` = 1 then `ma_nguoi_dung` else NULL end) VIRTUAL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_dia_chi_mac_dinh` (`ma_nguoi_dung_dia_chi_mac_dinh`),
  KEY `idx_dia_chi_nguoi_dung_mac_dinh_tao` (`ma_nguoi_dung`,`mac_dinh`,`thoi_gian_tao`),
  CONSTRAINT `fk_addresses_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `don_hang`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `don_hang` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned NOT NULL,
  `ma_nhan_vien_phu_trach` int(10) unsigned DEFAULT NULL,
  `ma_khuyen_mai_id` int(10) unsigned DEFAULT NULL,
  `ten_nguoi_nhan` varchar(100) NOT NULL,
  `sdt_nguoi_nhan` varchar(20) NOT NULL,
  `dia_chi_giao_hang` text NOT NULL,
  `ghi_chu` text DEFAULT NULL,
  `ghi_chu_nhan_vien` text DEFAULT NULL,
  `tam_tinh` decimal(12,2) NOT NULL,
  `tien_giam` decimal(12,2) NOT NULL DEFAULT 0.00,
  `phi_van_chuyen` decimal(12,2) NOT NULL DEFAULT 0.00,
  `tong_tien` decimal(12,2) NOT NULL,
  `phuong_thuc_thanh_toan` enum('cod','bank_transfer','card') NOT NULL DEFAULT 'cod',
  `trang_thai` enum('pending','confirmed','shipping','completed','cancelled') NOT NULL DEFAULT 'pending',
  `khoa_chong_lap` varchar(100) DEFAULT NULL,
  `trang_thai_chuan_bi` enum('none','preparing','packed','ready_to_ship') NOT NULL DEFAULT 'none',
  `trang_thai_hoan_tra` enum('none','requested','approved','rejected','completed') NOT NULL DEFAULT 'none',
  `ly_do_hoan_tra` text DEFAULT NULL,
  `trang_thai_hoan_tien` enum('none','pending','approved','rejected','refunded') NOT NULL DEFAULT 'none',
  `tien_hoan` decimal(12,2) NOT NULL DEFAULT 0.00,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  `thoi_gian_cap_nhat` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_don_hang_nguoi_dung_khoa` (`ma_nguoi_dung`,`khoa_chong_lap`),
  KEY `fk_orders_coupon` (`ma_khuyen_mai_id`),
  KEY `idx_don_hang_nguoi_dung_tao` (`ma_nguoi_dung`,`thoi_gian_tao`),
  KEY `idx_don_hang_trang_thai_tao` (`trang_thai`,`thoi_gian_tao`),
  KEY `idx_don_hang_nhan_vien_trang_thai_tao` (`ma_nhan_vien_phu_trach`,`trang_thai`,`thoi_gian_tao`),
  CONSTRAINT `fk_orders_coupon` FOREIGN KEY (`ma_khuyen_mai_id`) REFERENCES `ma_giam_gia` (`ma`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `gio_hang`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gio_hang` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned NOT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  `thoi_gian_cap_nhat` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `user_id` (`ma_nguoi_dung`),
  CONSTRAINT `fk_carts_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `hinh_anh_san_pham`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `hinh_anh_san_pham` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_san_pham` int(10) unsigned NOT NULL,
  `duong_dan_hinh_anh` varchar(500) NOT NULL,
  `anh_chinh` tinyint(1) DEFAULT 0,
  `thu_tu_hien_thi` int(10) unsigned DEFAULT 0,
  PRIMARY KEY (`ma`),
  KEY `idx_anh_san_pham_chinh_thu_tu` (`ma_san_pham`,`anh_chinh`,`thu_tu_hien_thi`),
  CONSTRAINT `fk_images_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `lich_su_trang_thai_don`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lich_su_trang_thai_don` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_don_hang` int(10) unsigned NOT NULL,
  `trang_thai_truoc` enum('pending','confirmed','shipping','completed','cancelled') DEFAULT NULL,
  `trang_thai_sau` enum('pending','confirmed','shipping','completed','cancelled') NOT NULL,
  `nguoi_thay_doi` int(10) unsigned DEFAULT NULL,
  `ghi_chu` varchar(500) DEFAULT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  KEY `fk_order_history_user` (`nguoi_thay_doi`),
  KEY `idx_order_history_order_created` (`ma_don_hang`,`thoi_gian_tao`),
  CONSTRAINT `fk_order_history_order` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_history_user` FOREIGN KEY (`nguoi_thay_doi`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `ma_giam_gia`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ma_giam_gia` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_khuyen_mai` varchar(50) NOT NULL,
  `ten` varchar(150) DEFAULT NULL,
  `mo_ta` text DEFAULT NULL,
  `loai_giam_gia` enum('percent','fixed') NOT NULL,
  `gia_tri_giam` decimal(12,2) NOT NULL,
  `don_hang_toi_thieu` decimal(12,2) DEFAULT 0.00,
  `giam_toi_da` decimal(12,2) DEFAULT NULL,
  `ma_danh_muc_ap_dung` int(10) unsigned DEFAULT NULL,
  `gioi_han_su_dung` int(10) unsigned DEFAULT NULL,
  `so_lan_da_dung` int(10) unsigned DEFAULT 0,
  `bat_dau_luc` datetime DEFAULT NULL,
  `ket_thuc_luc` datetime DEFAULT NULL,
  `dang_hoat_dong` tinyint(1) DEFAULT 1,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `code` (`ma_khuyen_mai`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `nguoi_dung`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `nguoi_dung` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ten` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `mat_khau_ma_hoa` varchar(255) NOT NULL,
  `so_dien_thoai` varchar(20) DEFAULT NULL,
  `dia_chi` text DEFAULT NULL,
  `vai_tro` enum('admin','staff','customer') NOT NULL DEFAULT 'customer',
  `dang_hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  `trang_thai_tai_khoan` enum('active','locked','suspended') NOT NULL DEFAULT 'active',
  `trang_thai_lam_viec` enum('working','on_leave','inactive') NOT NULL DEFAULT 'working',
  `chuc_danh` varchar(100) DEFAULT NULL,
  `bat_buoc_doi_mat_khau` tinyint(1) NOT NULL DEFAULT 0,
  `lan_dang_nhap_cuoi` datetime DEFAULT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  `thoi_gian_cap_nhat` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_nguoi_dung_vai_tro_tao` (`vai_tro`,`thoi_gian_tao`),
  KEY `idx_nguoi_dung_trang_thai_tao` (`trang_thai_tai_khoan`,`thoi_gian_tao`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `nhat_ky_dang_nhap`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `nhat_ky_dang_nhap` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned DEFAULT NULL,
  `email` varchar(150) NOT NULL,
  `dia_chi_ip` varchar(64) DEFAULT NULL,
  `trinh_duyet_nguoi_dung` varchar(255) DEFAULT NULL,
  `trang_thai` enum('success','failed') NOT NULL DEFAULT 'success',
  `ghi_chu` varchar(255) DEFAULT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  KEY `idx_login_logs_user` (`ma_nguoi_dung`,`thoi_gian_tao`),
  CONSTRAINT `fk_login_logs_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `nhat_ky_hoat_dong`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `nhat_ky_hoat_dong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned DEFAULT NULL,
  `hanh_dong` varchar(100) NOT NULL,
  `loai_doi_tuong` varchar(50) DEFAULT NULL,
  `ma_doi_tuong` int(10) unsigned DEFAULT NULL,
  `chi_tiet` text DEFAULT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  KEY `idx_nhat_ky_nguoi_dung_tao` (`ma_nguoi_dung`,`thoi_gian_tao`),
  CONSTRAINT `fk_activity_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `noi_dung_trang`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `noi_dung_trang` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_khu_vuc` varchar(80) NOT NULL,
  `tieu_de` varchar(200) NOT NULL,
  `noi_dung` longtext DEFAULT NULL,
  `du_lieu_bo_sung` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`du_lieu_bo_sung`)),
  `nguoi_cap_nhat` int(10) unsigned DEFAULT NULL,
  `thoi_gian_cap_nhat` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `section_key` (`ma_khu_vuc`),
  KEY `fk_site_content_user` (`nguoi_cap_nhat`),
  CONSTRAINT `fk_site_content_user` FOREIGN KEY (`nguoi_cap_nhat`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `phan_quyen_nguoi_dung`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `phan_quyen_nguoi_dung` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned NOT NULL,
  `ma_quyen` varchar(80) NOT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_user_permission` (`ma_nguoi_dung`,`ma_quyen`),
  CONSTRAINT `fk_user_perm_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `san_pham`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `san_pham` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_danh_muc` int(10) unsigned DEFAULT NULL,
  `ten` varchar(180) NOT NULL,
  `duong_dan` varchar(200) NOT NULL,
  `ma_sku` varchar(80) NOT NULL,
  `thuong_hieu` varchar(100) DEFAULT NULL,
  `ma_thuong_hieu` int(10) unsigned DEFAULT NULL,
  `mo_ta` text DEFAULT NULL,
  `gia_ban` decimal(12,2) NOT NULL CHECK (`gia_ban` >= 0),
  `gia_von` decimal(12,2) NOT NULL DEFAULT 0.00,
  `gia_niem_yet` decimal(12,2) DEFAULT NULL,
  `gia_khuyen_mai` decimal(12,2) DEFAULT NULL,
  `ton_kho` int(10) unsigned NOT NULL DEFAULT 0,
  `nguong_canh_bao_ton` int(10) unsigned NOT NULL DEFAULT 10,
  `so_luong_da_ban` int(10) unsigned NOT NULL DEFAULT 0,
  `noi_bat` tinyint(1) DEFAULT 0,
  `hang_moi` tinyint(1) DEFAULT 1,
  `ban_chay` tinyint(1) DEFAULT 0,
  `dang_hoat_dong` tinyint(1) DEFAULT 1,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  `thoi_gian_cap_nhat` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `slug` (`duong_dan`),
  UNIQUE KEY `uq_products_sku` (`ma_sku`),
  KEY `idx_san_pham_danh_muc_hoat_dong_tao` (`ma_danh_muc`,`dang_hoat_dong`,`thoi_gian_tao`),
  KEY `idx_san_pham_hoat_dong_tao` (`dang_hoat_dong`,`thoi_gian_tao`,`ma`),
  KEY `idx_san_pham_hoat_dong_gia` (`dang_hoat_dong`,`gia_ban`),
  KEY `idx_san_pham_hoat_dong_da_ban` (`dang_hoat_dong`,`so_luong_da_ban`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`ma_danh_muc`) REFERENCES `danh_muc` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `thanh_toan`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `thanh_toan` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_don_hang` int(10) unsigned NOT NULL,
  `phuong_thuc` enum('cod','bank_transfer','card') NOT NULL,
  `so_tien` decimal(12,2) NOT NULL,
  `trang_thai` enum('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  `ma_giao_dich` varchar(150) DEFAULT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  KEY `fk_payments_order` (`ma_don_hang`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `thuoc_tinh_san_pham`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `thuoc_tinh_san_pham` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_san_pham` int(10) unsigned NOT NULL,
  `ten_thuoc_tinh` varchar(100) NOT NULL,
  `gia_tri_thuoc_tinh` varchar(255) NOT NULL,
  PRIMARY KEY (`ma`),
  KEY `fk_attributes_product` (`ma_san_pham`),
  CONSTRAINT `fk_attributes_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `thuong_hieu`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `thuong_hieu` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ten` varchar(120) NOT NULL,
  `duong_dan` varchar(140) NOT NULL,
  `mo_ta` text DEFAULT NULL,
  `duong_dan_logo` varchar(500) DEFAULT NULL,
  `thu_tu_hien_thi` int(11) NOT NULL DEFAULT 0,
  `dang_hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `name` (`ten`),
  UNIQUE KEY `slug` (`duong_dan`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `yeu_cau_ho_tro`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `yeu_cau_ho_tro` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned DEFAULT NULL,
  `ma_don_hang` int(10) unsigned DEFAULT NULL,
  `ten_khach_hang` varchar(120) NOT NULL,
  `sdt_khach_hang` varchar(30) DEFAULT NULL,
  `loai_yeu_cau` enum('inquiry','return_guide','complaint','feedback','other') NOT NULL DEFAULT 'inquiry',
  `chu_de` varchar(200) NOT NULL,
  `tin_nhan` text NOT NULL,
  `phan_hoi_nhan_vien` text DEFAULT NULL,
  `trang_thai` enum('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
  `ma_nhan_vien_phu_trach` int(10) unsigned DEFAULT NULL,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  `thoi_gian_cap_nhat` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma`),
  KEY `fk_ticket_user` (`ma_nguoi_dung`),
  KEY `fk_ticket_order` (`ma_don_hang`),
  KEY `idx_ho_tro_nhan_vien_trang_thai_tao` (`ma_nhan_vien_phu_trach`,`trang_thai`,`thoi_gian_tao`),
  CONSTRAINT `fk_ticket_order` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma`) ON DELETE SET NULL,
  CONSTRAINT `fk_ticket_staff` FOREIGN KEY (`ma_nhan_vien_phu_trach`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL,
  CONSTRAINT `fk_ticket_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-11 20:09:35
