require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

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
    multipleStatements: true
  });
  try {
    await connection.query(sql);
    console.log(`Đã áp dụng schema 15 bảng từ ${schemaPath}`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(`Không thể khởi tạo cơ sở dữ liệu: ${error.message}`);
  process.exitCode = 1;
});
