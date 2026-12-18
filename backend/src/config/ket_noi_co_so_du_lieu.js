const mysql = require('mysql2/promise');
require('dotenv').config();
const { rewriteSql, restoreRows, wrapConnection } = require('./ten_co_so_du_lieu');
const getTidbSslOptions = require('./cau_hinh_tls_tidb');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cua_hang_sach',
  ssl: getTidbSslOptions(),
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true
});

module.exports = new Proxy(pool, {
  get(target, property) {
    if (property === 'query' || property === 'execute') {
      return async (sql, ...args) => restoreRows(await target[property](rewriteSql(sql), ...args));
    }
    if (property === 'getConnection') {
      return async (...args) => wrapConnection(await target.getConnection(...args));
    }
    const value = target[property];
    return typeof value === 'function' ? value.bind(target) : value;
  }
});
