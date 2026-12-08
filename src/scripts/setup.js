require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });
  await connection.query('CREATE DATABASE IF NOT EXISTS webbansach_node CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  await connection.query('USE webbansach_node');
  const [tables] = await connection.query("SHOW TABLES LIKE 'products'");
  if (tables.length) {
    const [productColumns] = await connection.query('SHOW COLUMNS FROM products');
    const columns = new Set(productColumns.map((column) => column.Field));
    if (!columns.has('sku')) await connection.query('ALTER TABLE products ADD COLUMN sku VARCHAR(80) NULL AFTER slug');
    if (!columns.has('promo_price')) await connection.query('ALTER TABLE products ADD COLUMN promo_price DECIMAL(12,2) NULL AFTER original_price');
    if (!columns.has('is_bestseller')) await connection.query('ALTER TABLE products ADD COLUMN is_bestseller BOOLEAN DEFAULT FALSE AFTER is_new');

    await connection.query("UPDATE products SET sku=CONCAT('SKU', LPAD(id, 6, '0')) WHERE sku IS NULL OR sku='' ");
    await connection.query('ALTER TABLE products MODIFY sku VARCHAR(80) NOT NULL');
    try { await connection.query('ALTER TABLE products ADD UNIQUE KEY uq_products_sku (sku)'); } catch (error) { if (error.code !== 'ER_DUP_KEYNAME') throw error; }
  }

  await connection.query(`CREATE TABLE IF NOT EXISTS webbansach_node.product_attributes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id INT UNSIGNED NOT NULL,
    attribute_name VARCHAR(100) NOT NULL,
    attribute_value VARCHAR(255) NOT NULL,
    CONSTRAINT fk_attributes_product FOREIGN KEY (product_id) REFERENCES webbansach_node.products(id) ON DELETE CASCADE
  )`);
  await connection.query(`CREATE TABLE IF NOT EXISTS webbansach_node.product_variants (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id INT UNSIGNED NOT NULL,
    sku VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(12,2) NOT NULL CHECK (price > 0),
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES webbansach_node.products(id) ON DELETE CASCADE
  )`);
  await connection.end();
  console.log('Database sẵn sàng.');
})().catch((error) => {
  console.error(`Database setup thất bại: ${error.code || error.message}`);
  process.exitCode = 1;
});
