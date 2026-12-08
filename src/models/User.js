const db = require('../config/database');

class User {
  static findByEmail(email) {
    return db.execute('SELECT * FROM users WHERE email=? AND is_active=TRUE', [email]);
  }
  static findById(id) {
    return db.execute('SELECT id,name,email,phone,address,role FROM users WHERE id=?', [id]);
  }
  static emailExists(email) {
    return db.execute('SELECT id FROM users WHERE email=?', [email]);
  }
  static create({ name, email, passwordHash, phone, address }) {
    return db.execute('INSERT INTO users (name,email,password_hash,phone,address) VALUES (?,?,?,?,?)', [name, email, passwordHash, phone || null, address || null]);
  }
  static updateProfile(id, name, phone, address) {
    return db.execute('UPDATE users SET name=?, phone=?, address=? WHERE id=?', [name, phone || null, address || null, id]);
  }
  static passwordHash(id) {
    return db.execute('SELECT password_hash FROM users WHERE id=?', [id]);
  }
  static updatePassword(id, passwordHash) {
    return db.execute('UPDATE users SET password_hash=? WHERE id=?', [passwordHash, id]);
  }
}

module.exports = User;
