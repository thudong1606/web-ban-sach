require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/ket_noi_co_so_du_lieu');

(async () => {
  try {
    const adminHash = await bcrypt.hash('Admin123!', 10);
    const staffHash = await bcrypt.hash('Staff123!', 10);
    const customerHash = await bcrypt.hash('Customer123!', 10);
    await db.execute(`INSERT IGNORE INTO users (name,email,password_hash,phone,address,role) VALUES (?,?,?,?,?,?)`,
      ['Quản trị viên', 'admin@webbansach.local', adminHash, '0900000000', 'Hà Nội', 'admin']);
    await db.execute(`INSERT IGNORE INTO users (name,email,password_hash,phone,address,role) VALUES (?,?,?,?,?,?)`,
      ['Khách hàng Mẫu', 'customer@webbansach.local', customerHash, '0912345678', 'TP. Hồ Chí Minh', 'customer']);
    await db.execute(`INSERT IGNORE INTO users (name,email,password_hash,phone,address,role) VALUES (?,?,?,?,?,?)`,
      ['Nhân viên Mẫu', 'staff@webbansach.local', staffHash, '0911111111', 'TP. Hồ Chí Minh', 'staff']);
    console.log('Seed tài khoản thành công.');
  } catch (error) {
    console.error('Seed thất bại:', error.message);
  } finally {
    await db.end();
  }
})();
