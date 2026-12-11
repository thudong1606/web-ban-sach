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

DROP TABLE IF EXISTS `bang_quang_cao`;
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
-- Dumping data for table `bang_quang_cao`
--

LOCK TABLES `bang_quang_cao` WRITE;
/*!40000 ALTER TABLE `bang_quang_cao` DISABLE KEYS */;
INSERT INTO `bang_quang_cao` VALUES
(1,'Tuần lễ Sách Hay 2026','Giảm đến 30% cho các đầu sách kỹ năng & văn học','https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=1200','/shop',1,1,'2026-12-10 05:37:45');
/*!40000 ALTER TABLE `bang_quang_cao` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bien_dong_kho`
--

DROP TABLE IF EXISTS `bien_dong_kho`;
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
  CONSTRAINT `fk_inv_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_inv_user` FOREIGN KEY (`nguoi_tao`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bien_dong_kho`
--

LOCK TABLES `bien_dong_kho` WRITE;
/*!40000 ALTER TABLE `bien_dong_kho` DISABLE KEYS */;
/*!40000 ALTER TABLE `bien_dong_kho` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bien_the_san_pham`
--

DROP TABLE IF EXISTS `bien_the_san_pham`;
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
-- Dumping data for table `bien_the_san_pham`
--

LOCK TABLES `bien_the_san_pham` WRITE;
/*!40000 ALTER TABLE `bien_the_san_pham` DISABLE KEYS */;
INSERT INTO `bien_the_san_pham` VALUES
(1,7,'TESTCRUD001-B1','Bản thường',95000.00,10,1,'2026-12-02 15:24:57');
/*!40000 ALTER TABLE `bien_the_san_pham` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chi_tiet_don_hang`
--

DROP TABLE IF EXISTS `chi_tiet_don_hang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `chi_tiet_don_hang` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_don_hang` int(10) unsigned NOT NULL,
  `ma_san_pham` int(10) unsigned DEFAULT NULL,
  `product_name` varchar(180) NOT NULL,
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
-- Dumping data for table `chi_tiet_don_hang`
--

LOCK TABLES `chi_tiet_don_hang` WRITE;
/*!40000 ALTER TABLE `chi_tiet_don_hang` DISABLE KEYS */;
/*!40000 ALTER TABLE `chi_tiet_don_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chi_tiet_gio_hang`
--

DROP TABLE IF EXISTS `chi_tiet_gio_hang`;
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
-- Dumping data for table `chi_tiet_gio_hang`
--

LOCK TABLES `chi_tiet_gio_hang` WRITE;
/*!40000 ALTER TABLE `chi_tiet_gio_hang` DISABLE KEYS */;
INSERT INTO `chi_tiet_gio_hang` VALUES
(2,1,1,7),
(4,2,1,2);
/*!40000 ALTER TABLE `chi_tiet_gio_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `danh_gia`
--

DROP TABLE IF EXISTS `danh_gia`;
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
  KEY `fk_reviews_product` (`ma_san_pham`),
  CONSTRAINT `fk_reviews_order` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `danh_gia`
--

LOCK TABLES `danh_gia` WRITE;
/*!40000 ALTER TABLE `danh_gia` DISABLE KEYS */;
/*!40000 ALTER TABLE `danh_gia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `danh_muc`
--

DROP TABLE IF EXISTS `danh_muc`;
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
-- Dumping data for table `danh_muc`
--

LOCK TABLES `danh_muc` WRITE;
/*!40000 ALTER TABLE `danh_muc` DISABLE KEYS */;
INSERT INTO `danh_muc` VALUES
(1,NULL,'Tiểu thuyết','tieu-thuyet','Những tựa truyện hấp dẫn',0,1,'2026-12-02 11:55:05'),
(2,NULL,'Kinh doanh','kinh-doanh','Sách phát triển bản thân và kinh doanh',0,1,'2026-12-02 11:55:05'),
(3,NULL,'Kỹ năng sống','ky-nang-song','Góc tri thức và thói quen tốt',0,1,'2026-12-02 11:55:05'),
(4,NULL,'Thiếu nhi','thieu-nhi','Sách dành cho trẻ em',0,1,'2026-12-02 11:55:05'),
(5,NULL,'Ngoại ngữ','ngoai-ngu','Tài liệu học ngôn ngữ',0,1,'2026-12-02 11:55:05');
/*!40000 ALTER TABLE `danh_muc` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dia_chi`
--

DROP TABLE IF EXISTS `dia_chi`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `dia_chi` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_dung` int(10) unsigned NOT NULL,
  `ten_nguoi_nhan` varchar(100) NOT NULL,
  `so_dien_thoai` varchar(20) NOT NULL,
  `dia_chi_chi_tiet` text NOT NULL,
  `is_default` tinyint(1) DEFAULT 0,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma`),
  KEY `fk_addresses_user` (`ma_nguoi_dung`),
  CONSTRAINT `fk_addresses_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dia_chi`
--

LOCK TABLES `dia_chi` WRITE;
/*!40000 ALTER TABLE `dia_chi` DISABLE KEYS */;
/*!40000 ALTER TABLE `dia_chi` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `don_hang`
--

DROP TABLE IF EXISTS `don_hang`;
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
  `trang_thai_chuan_bi` enum('none','preparing','packed','ready_to_ship') NOT NULL DEFAULT 'none',
  `trang_thai_hoan_tra` enum('none','requested','approved','rejected','completed') NOT NULL DEFAULT 'none',
  `ly_do_hoan_tra` text DEFAULT NULL,
  `trang_thai_hoan_tien` enum('none','pending','approved','rejected','refunded') NOT NULL DEFAULT 'none',
  `tien_hoan` decimal(12,2) NOT NULL DEFAULT 0.00,
  `thoi_gian_tao` timestamp NULL DEFAULT current_timestamp(),
  `thoi_gian_cap_nhat` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma`),
  KEY `fk_orders_user` (`ma_nguoi_dung`),
  KEY `fk_orders_coupon` (`ma_khuyen_mai_id`),
  CONSTRAINT `fk_orders_coupon` FOREIGN KEY (`ma_khuyen_mai_id`) REFERENCES `ma_giam_gia` (`ma`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `don_hang`
--

LOCK TABLES `don_hang` WRITE;
/*!40000 ALTER TABLE `don_hang` DISABLE KEYS */;
/*!40000 ALTER TABLE `don_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gio_hang`
--

DROP TABLE IF EXISTS `gio_hang`;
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
-- Dumping data for table `gio_hang`
--

LOCK TABLES `gio_hang` WRITE;
/*!40000 ALTER TABLE `gio_hang` DISABLE KEYS */;
INSERT INTO `gio_hang` VALUES
(1,1,'2026-12-02 13:04:44','2026-12-02 13:04:44'),
(2,2,'2026-12-02 16:31:23','2026-12-02 16:31:23'),
(3,3,'2026-12-10 06:00:10','2026-12-10 06:00:10');
/*!40000 ALTER TABLE `gio_hang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `hinh_anh_san_pham`
--

DROP TABLE IF EXISTS `hinh_anh_san_pham`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `hinh_anh_san_pham` (
  `ma` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ma_san_pham` int(10) unsigned NOT NULL,
  `duong_dan_hinh_anh` varchar(500) NOT NULL,
  `anh_chinh` tinyint(1) DEFAULT 0,
  `thu_tu_hien_thi` int(10) unsigned DEFAULT 0,
  PRIMARY KEY (`ma`),
  KEY `fk_images_product` (`ma_san_pham`),
  CONSTRAINT `fk_images_product` FOREIGN KEY (`ma_san_pham`) REFERENCES `san_pham` (`ma`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hinh_anh_san_pham`
--

LOCK TABLES `hinh_anh_san_pham` WRITE;
/*!40000 ALTER TABLE `hinh_anh_san_pham` DISABLE KEYS */;
INSERT INTO `hinh_anh_san_pham` VALUES
(1,1,'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600',1,1),
(2,2,'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=600',1,1),
(3,3,'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=600',1,1),
(4,4,'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600',1,1),
(5,5,'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=600',1,1),
(6,6,'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=600',1,1),
(7,1,'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600',1,1),
(8,2,'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=600',1,1),
(9,3,'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=600',1,1),
(10,4,'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600',1,1),
(11,5,'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=600',1,1),
(12,6,'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=600',1,1);
/*!40000 ALTER TABLE `hinh_anh_san_pham` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lich_su_trang_thai_don`
--

DROP TABLE IF EXISTS `lich_su_trang_thai_don`;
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
-- Dumping data for table `lich_su_trang_thai_don`
--

LOCK TABLES `lich_su_trang_thai_don` WRITE;
/*!40000 ALTER TABLE `lich_su_trang_thai_don` DISABLE KEYS */;
/*!40000 ALTER TABLE `lich_su_trang_thai_don` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ma_giam_gia`
--

DROP TABLE IF EXISTS `ma_giam_gia`;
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
-- Dumping data for table `ma_giam_gia`
--

LOCK TABLES `ma_giam_gia` WRITE;
/*!40000 ALTER TABLE `ma_giam_gia` DISABLE KEYS */;
INSERT INTO `ma_giam_gia` VALUES
(1,'WELCOME10',NULL,NULL,'percent',10.00,100000.00,50000.00,NULL,10,0,'2026-12-02 11:55:00','2027-03-02 11:55:00',1,'2026-12-02 11:55:05'),
(2,'BOOK50000',NULL,NULL,'fixed',50000.00,300000.00,NULL,NULL,500,0,'2026-12-02 18:55:05','2027-03-02 18:55:05',1,'2026-12-02 11:55:05');
/*!40000 ALTER TABLE `ma_giam_gia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nguoi_dung`
--

DROP TABLE IF EXISTS `nguoi_dung`;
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
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nguoi_dung`
--

LOCK TABLES `nguoi_dung` WRITE;
/*!40000 ALTER TABLE `nguoi_dung` DISABLE KEYS */;
INSERT INTO `nguoi_dung` VALUES
(1,'Quản trị viên','admin@webbansach.local','$2b$10$hhXXwpyCtZWYNqnnbezVOeeMp7QvXzHzHUrjVUeR8./7nNKyWbfue','0900000000','Hà Nội','admin',1,'active','working',NULL,0,'2026-12-10 13:21:46','2026-12-02 11:59:14','2026-12-10 06:21:46'),
(2,'Khách hàng Mẫu','customer@webbansach.local','$2b$10$E.FBYXeQBv0tjdR9tvLReO3a3Yzno8g6QyY1qA8D3Df6rQrc4pp9i','0912345678','TP. Hồ Chí Minh','customer',1,'active','working',NULL,0,'2026-12-10 12:57:47','2026-12-02 11:59:14','2026-12-10 05:57:47'),
(3,'Nhân viên Mẫu','staff@webbansach.local','$2b$10$w4gq.F7i9rpRX1fHHXD38u//n5qwnaRRQxXGpY601OwTnK0ienhhe','0911111111','TP. Hồ Chí Minh','staff',1,'active','working',NULL,0,'2026-12-10 13:03:41','2026-12-02 11:59:14','2026-12-10 06:03:41');
/*!40000 ALTER TABLE `nguoi_dung` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nhat_ky_dang_nhap`
--

DROP TABLE IF EXISTS `nhat_ky_dang_nhap`;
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
-- Dumping data for table `nhat_ky_dang_nhap`
--

LOCK TABLES `nhat_ky_dang_nhap` WRITE;
/*!40000 ALTER TABLE `nhat_ky_dang_nhap` DISABLE KEYS */;
INSERT INTO `nhat_ky_dang_nhap` VALUES
(1,1,'admin@webbansach.local','::ffff:127.0.0.1','node','success','Đăng nhập thành công','2026-12-10 05:43:03'),
(2,1,'admin@webbansach.local','::ffff:127.0.0.1','node','success','Đăng nhập thành công','2026-12-10 05:43:28'),
(3,1,'admin@webbansach.local','::1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818','success','Đăng nhập thành công','2026-12-10 05:46:40'),
(4,1,'admin@webbansach.local','::1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','success','Đăng nhập thành công','2026-12-10 05:47:48'),
(5,2,'customer@webbansach.local','::1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','success','Đăng nhập thành công','2026-12-10 05:57:47'),
(6,3,'staff@webbansach.local','::ffff:127.0.0.1','node','success','Đăng nhập thành công','2026-12-10 05:58:17'),
(7,1,'admin@webbansach.local','::ffff:127.0.0.1','node','success','Đăng nhập thành công','2026-12-10 05:58:17'),
(8,3,'staff@webbansach.local','::1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','success','Đăng nhập thành công','2026-12-10 06:00:10'),
(9,1,'admin@webbansach.local','::1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','success','Đăng nhập thành công','2026-12-10 06:01:26'),
(10,3,'staff@webbansach.local','::1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','success','Đăng nhập thành công','2026-12-10 06:03:41'),
(11,1,'admin@webbansach.local','::1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','success','Đăng nhập thành công','2026-12-10 06:21:46');
/*!40000 ALTER TABLE `nhat_ky_dang_nhap` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nhat_ky_hoat_dong`
--

DROP TABLE IF EXISTS `nhat_ky_hoat_dong`;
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
  KEY `fk_activity_user` (`ma_nguoi_dung`),
  CONSTRAINT `fk_activity_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nhat_ky_hoat_dong`
--

LOCK TABLES `nhat_ky_hoat_dong` WRITE;
/*!40000 ALTER TABLE `nhat_ky_hoat_dong` DISABLE KEYS */;
INSERT INTO `nhat_ky_hoat_dong` VALUES
(1,1,'UPDATE_ACCOUNT','user',1,'Cập nhật thông tin / trạng thái: active','2026-12-10 05:48:04'),
(2,1,'UPDATE_COUPON','coupon',1,'WELCOME10','2026-12-10 05:50:09'),
(3,1,'UPDATE_STAFF_PERMISSIONS','user',3,'Quyền: orders.view, products.view, inventory.view, support.manage, reviews.view','2026-12-10 05:58:17'),
(4,1,'UPDATE_STAFF_PERMISSIONS','user',3,'Quyền: Không có','2026-12-10 05:58:17'),
(5,1,'UPDATE_ACCOUNT','user',3,'Cập nhật thông tin / trạng thái: active','2026-12-10 06:01:43'),
(6,1,'UPDATE_ACCOUNT','user',3,'Cập nhật thông tin / trạng thái: active','2026-12-10 06:02:05'),
(7,1,'UPDATE_STAFF_PERMISSIONS','user',3,'Quyền: orders.view, orders.shipping, products.view, products.edit, products.price, reviews.reply, support.manage, products.images, products.create, products.manage, orders.refund_approve, orders.manage, inventory.view, inventory.manage, reviews.view','2026-12-10 06:02:35'),
(8,1,'UPDATE_ACCOUNT','user',3,'Cập nhật thông tin / trạng thái: active','2026-12-10 06:02:42');
/*!40000 ALTER TABLE `nhat_ky_hoat_dong` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `noi_dung_trang`
--

DROP TABLE IF EXISTS `noi_dung_trang`;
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
-- Dumping data for table `noi_dung_trang`
--

LOCK TABLES `noi_dung_trang` WRITE;
/*!40000 ALTER TABLE `noi_dung_trang` DISABLE KEYS */;
INSERT INTO `noi_dung_trang` VALUES
(1,'home','Trang chủ','Khám phá kho sách chọn lọc tại Pinkly Book Store với ưu đãi mỗi ngày.','{\"heroTitle\":\"Pinkly Book Store\",\"heroSubtitle\":\"Tri thức mỗi ngày, giao nhanh toàn quốc\",\"featuredTitle\":\"Sách nổi bật\"}',NULL,'2026-12-10 05:37:45'),
(2,'about','Giới thiệu','Pinkly Book Store là nhà sách trực tuyến cung cấp sách văn học, kinh doanh, kỹ năng sống, thiếu nhi và ngoại ngữ chính hãng.','{}',NULL,'2026-12-10 05:37:45'),
(3,'purchase_policy','Chính sách mua hàng','Hỗ trợ đổi trả trong 7 ngày nếu sách lỗi in ấn hoặc hư hỏng trong quá trình vận chuyển. Hỗ trợ thanh toán COD, chuyển khoản và thẻ.','{}',NULL,'2026-12-10 05:37:45'),
(4,'shipping_policy','Chính sách vận chuyển','Miễn phí vận chuyển cho đơn hàng từ 500.000đ. Đơn hàng dưới 500.000đ phí đồng giá 30.000đ toàn quốc. Thời gian giao hàng 2-4 ngày làm việc.','{}',NULL,'2026-12-10 05:37:45'),
(5,'contact','Thông tin liên hệ','Hotline: 1900 6868 | Email: support@pinklybook.vn | Địa chỉ: 123 Nguyễn Huệ, Quận 1, TP.HCM | Giờ làm việc: 08:00 - 21:00','{\"phone\":\"1900 6868\",\"email\":\"support@pinklybook.vn\",\"address\":\"123 Nguyễn Huệ, Quận 1, TP.HCM\",\"hours\":\"08:00 - 21:00\"}',NULL,'2026-12-10 05:37:45'),
(6,'announcement','Thông báo hệ thống','Chào mừng bạn đến với Pinkly Book Store! Nhập mã WELCOME10 để được giảm 10% cho đơn từ 100.000đ.','{\"isActive\":true}',NULL,'2026-12-10 05:37:45');
/*!40000 ALTER TABLE `noi_dung_trang` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `phan_quyen_nguoi_dung`
--

DROP TABLE IF EXISTS `phan_quyen_nguoi_dung`;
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
-- Dumping data for table `phan_quyen_nguoi_dung`
--

LOCK TABLES `phan_quyen_nguoi_dung` WRITE;
/*!40000 ALTER TABLE `phan_quyen_nguoi_dung` DISABLE KEYS */;
INSERT INTO `phan_quyen_nguoi_dung` VALUES
(6,3,'orders.view','2026-12-10 06:02:35'),
(7,3,'orders.shipping','2026-12-10 06:02:35'),
(8,3,'products.view','2026-12-10 06:02:35'),
(9,3,'products.edit','2026-12-10 06:02:35'),
(10,3,'products.price','2026-12-10 06:02:35'),
(11,3,'reviews.reply','2026-12-10 06:02:35'),
(12,3,'support.manage','2026-12-10 06:02:35'),
(13,3,'products.images','2026-12-10 06:02:35'),
(14,3,'products.create','2026-12-10 06:02:35'),
(15,3,'products.manage','2026-12-10 06:02:35'),
(16,3,'orders.refund_approve','2026-12-10 06:02:35'),
(17,3,'orders.manage','2026-12-10 06:02:35'),
(18,3,'inventory.view','2026-12-10 06:02:35'),
(19,3,'inventory.manage','2026-12-10 06:02:35'),
(20,3,'reviews.view','2026-12-10 06:02:35');
/*!40000 ALTER TABLE `phan_quyen_nguoi_dung` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `san_pham`
--

DROP TABLE IF EXISTS `san_pham`;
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
  KEY `fk_products_category` (`ma_danh_muc`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`ma_danh_muc`) REFERENCES `danh_muc` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `san_pham`
--

LOCK TABLES `san_pham` WRITE;
/*!40000 ALTER TABLE `san_pham` DISABLE KEYS */;
INSERT INTO `san_pham` VALUES
(1,1,'Nhà Giả Kim','nha-gia-kim','SKU000001','NXB Hội Nhà Văn',NULL,'Cuốn tiểu thuyết triết lý được yêu thích nhất của Paulo Coelho.',79000.00,51350.00,89000.00,NULL,48,10,320,1,0,0,1,'2026-12-02 11:55:05','2026-12-10 05:37:43'),
(2,2,'Dám Bị Ghét','dam-bi-ghet','SKU000002','NXB Thế Giới',NULL,'Cuốn sách về tự do, hạnh phúc và tâm lý học Adler.',128000.00,83200.00,150000.00,NULL,35,10,240,1,1,0,1,'2026-12-02 11:55:05','2026-12-10 05:37:43'),
(3,3,'Atomic Habits','atomic-habits','SKU000003','NXB Tổng Hợp',NULL,'Cách thức xây dựng thói quen nhỏ để tạo ra kết quả lớn.',145000.00,94250.00,180000.00,NULL,42,10,410,1,1,0,1,'2026-12-02 11:55:05','2026-12-10 05:37:43'),
(4,1,'Tuổi Trẻ Đáng Giá Bao Nhiêu','tuoi-tre-dang-gia-bao-nhieu','SKU000004','NXB Trẻ',NULL,'Hành trang cho tuổi trẻ về việc sống có mục đích.',85000.00,55250.00,95000.00,NULL,25,10,190,0,1,0,1,'2026-12-02 11:55:05','2026-12-10 05:37:43'),
(5,4,'Dế Mèn Phiêu Lưu Ký','de-men-phieu-luu-ky','SKU000005','NXB Kim Đồng',NULL,'Tác phẩm kinh điển dành cho thiếu nhi.',69000.00,44850.00,79000.00,NULL,60,10,280,1,0,0,1,'2026-12-02 11:55:05','2026-12-10 05:37:43'),
(6,5,'English Grammar in Use','english-grammar-in-use','SKU000006','Cambridge',NULL,'Sách ngữ pháp tiếng Anh nổi tiếng toàn cầu.',210000.00,136500.00,230000.00,NULL,18,10,130,0,1,0,0,'2026-12-02 11:55:05','2026-12-10 05:37:43'),
(7,1,'Sách kiểm thử đã sửa','sach-kiem-thu-da-sua','TESTCRUD001','Test',NULL,'Đã cập nhật',95000.00,61750.00,115000.00,90000.00,10,10,0,0,1,1,0,'2026-12-02 15:24:57','2026-12-10 05:37:43'),
(8,2,'test','test','12344','Nam Phuong',NULL,NULL,120000.00,78000.00,120000.00,12000.00,1,10,0,0,1,0,1,'2026-12-10 05:16:54','2026-12-10 05:37:43');
/*!40000 ALTER TABLE `san_pham` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `thanh_toan`
--

DROP TABLE IF EXISTS `thanh_toan`;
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
-- Dumping data for table `thanh_toan`
--

LOCK TABLES `thanh_toan` WRITE;
/*!40000 ALTER TABLE `thanh_toan` DISABLE KEYS */;
/*!40000 ALTER TABLE `thanh_toan` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `thuoc_tinh_san_pham`
--

DROP TABLE IF EXISTS `thuoc_tinh_san_pham`;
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
-- Dumping data for table `thuoc_tinh_san_pham`
--

LOCK TABLES `thuoc_tinh_san_pham` WRITE;
/*!40000 ALTER TABLE `thuoc_tinh_san_pham` DISABLE KEYS */;
INSERT INTO `thuoc_tinh_san_pham` VALUES
(1,7,'Ngôn ngữ','Tiếng Việt');
/*!40000 ALTER TABLE `thuoc_tinh_san_pham` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `thuong_hieu`
--

DROP TABLE IF EXISTS `thuong_hieu`;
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
-- Dumping data for table `thuong_hieu`
--

LOCK TABLES `thuong_hieu` WRITE;
/*!40000 ALTER TABLE `thuong_hieu` DISABLE KEYS */;
INSERT INTO `thuong_hieu` VALUES
(1,'NXB Hội Nhà Văn','nxb-hoi-nha-van',NULL,NULL,1,1,'2026-12-10 05:37:45'),
(2,'NXB Thế Giới','nxb-the-gioi',NULL,NULL,2,1,'2026-12-10 05:37:45'),
(3,'NXB Tổng Hợp','nxb-tong-hop',NULL,NULL,3,1,'2026-12-10 05:37:45'),
(4,'NXB Trẻ','nxb-tre',NULL,NULL,4,1,'2026-12-10 05:37:45'),
(5,'NXB Kim Đồng','nxb-kim-ong',NULL,NULL,5,1,'2026-12-10 05:37:45'),
(6,'Cambridge','cambridge',NULL,NULL,6,1,'2026-12-10 05:37:45'),
(7,'Test','test',NULL,NULL,7,1,'2026-12-10 05:37:45'),
(8,'Nam Phuong','nam-phuong',NULL,NULL,8,1,'2026-12-10 05:37:45');
/*!40000 ALTER TABLE `thuong_hieu` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `yeu_cau_ho_tro`
--

DROP TABLE IF EXISTS `yeu_cau_ho_tro`;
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
  KEY `fk_ticket_staff` (`ma_nhan_vien_phu_trach`),
  CONSTRAINT `fk_ticket_order` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma`) ON DELETE SET NULL,
  CONSTRAINT `fk_ticket_staff` FOREIGN KEY (`ma_nhan_vien_phu_trach`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL,
  CONSTRAINT `fk_ticket_user` FOREIGN KEY (`ma_nguoi_dung`) REFERENCES `nguoi_dung` (`ma`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `yeu_cau_ho_tro`
--

LOCK TABLES `yeu_cau_ho_tro` WRITE;
/*!40000 ALTER TABLE `yeu_cau_ho_tro` DISABLE KEYS */;
/*!40000 ALTER TABLE `yeu_cau_ho_tro` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'cua_hang_sach'
--

--
-- Dumping routines for database 'cua_hang_sach'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-11 20:01:29
