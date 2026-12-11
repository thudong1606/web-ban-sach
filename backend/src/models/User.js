const db = require('../config/ket_noi_co_so_du_lieu');

class User {
  static findByEmail(email) {
    return db.execute('SELECT * FROM users WHERE email=?', [email]);
  }
  static findById(id) {
    return db.execute(
      'SELECT id,name,email,phone,address,role,is_active,account_status,work_status,staff_title,must_change_password,last_login_at,created_at FROM users WHERE id=?',
      [id]
    );
  }
  static emailExists(email) {
    return db.execute('SELECT id FROM users WHERE email=?', [email]);
  }
  static create({ name, email, passwordHash, phone, address, role = 'customer', staffTitle = null }) {
    return db.execute(
      'INSERT INTO users (name,email,password_hash,phone,address,role,staff_title) VALUES (?,?,?,?,?,?,?)',
      [name, email, passwordHash, phone || null, address || null, role, staffTitle]
    );
  }
  static updateProfile(id, name, phone, address) {
    return db.execute('UPDATE users SET name=?, phone=?, address=? WHERE id=?', [name, phone || null, address || null, id]);
  }
  static passwordHash(id) {
    return db.execute('SELECT password_hash FROM users WHERE id=?', [id]);
  }
  static updatePassword(id, passwordHash) {
    return db.execute('UPDATE users SET password_hash=?, must_change_password=FALSE WHERE id=?', [passwordHash, id]);
  }
  static permissions(userId) {
    return db.execute('SELECT permission_key FROM user_permissions WHERE user_id=? ORDER BY permission_key', [userId]);
  }
}

module.exports = User;
