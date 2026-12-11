const mysql = require('mysql2/promise');
require('dotenv').config();

const isVercel = Boolean(process.env.VERCEL);
const dbHost = process.env.DB_HOST || (isVercel ? '' : '127.0.0.1');

if (isVercel && (!dbHost || ['localhost', '127.0.0.1', '::1'].includes(dbHost.toLowerCase()))) {
  throw new Error('Set DB_HOST to a publicly reachable hosted database before deploying to Vercel.');
}

const pool = mysql.createPool({
  host: dbHost,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'webbansach_node',
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true
});

module.exports = pool;
