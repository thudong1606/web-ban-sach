require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const getTidbSslOptions = require('../config/cau_hinh_tls_tidb');

const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');

async function main() {
  if (!fs.existsSync(schemaPath)) throw new Error(`Không tìm thấy schema: ${schemaPath}`);
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const tableCount = (sql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:`?[\w]+`?)/gi) || []).length;
  if (tableCount !== 15) throw new Error(`Schema phải có đúng 15 bảng, hiện tìm thấy ${tableCount}.`);

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ssl: getTidbSslOptions(),
    multipleStatements: true
  });
  try {
    await connection.query(sql);
    const databaseName = process.env.DB_NAME || 'cua_hang_sach';
    const [productColumns] = await connection.execute(
      'SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=?',
      [databaseName, 'san_pham']
    );
    if (!productColumns.some((column) => column.COLUMN_NAME === 'danh_sach_hinh_anh')) {
      await connection.query('ALTER TABLE `san_pham` ADD COLUMN `danh_sach_hinh_anh` JSON NULL');
    }

    const [[legacyImageTable]] = await connection.execute(
      'SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME=?',
      [databaseName, 'hinh_anh_san_pham']
    );
    if (Number(legacyImageTable.total) > 0) {
      const [legacyImages] = await connection.query(
        'SELECT ma_san_pham,duong_dan_hinh_anh FROM hinh_anh_san_pham ORDER BY ma_san_pham,thu_tu_hien_thi,ma'
      );
      const imagesByProduct = new Map();
      for (const image of legacyImages) {
        const images = imagesByProduct.get(image.ma_san_pham) || [];
        if (image.duong_dan_hinh_anh) images.push(image.duong_dan_hinh_anh);
        imagesByProduct.set(image.ma_san_pham, images);
      }
      for (const [productId, images] of imagesByProduct) {
        await connection.execute(
          'UPDATE san_pham SET danh_sach_hinh_anh=? WHERE ma=? AND (danh_sach_hinh_anh IS NULL OR JSON_LENGTH(danh_sach_hinh_anh)=0)',
          [JSON.stringify(images), productId]
        );
      }
      await connection.query('DROP TABLE `hinh_anh_san_pham`');
    }
    console.log(`Đã áp dụng schema 15 bảng từ ${schemaPath}`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(`Không thể khởi tạo cơ sở dữ liệu: ${error.message}`);
  process.exitCode = 1;
});
