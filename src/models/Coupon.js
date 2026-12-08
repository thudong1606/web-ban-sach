const db = require('../config/database');

class Coupon {
  static findAll() { return db.query('SELECT * FROM coupons ORDER BY created_at DESC'); }
  static findById(id) { return db.execute('SELECT * FROM coupons WHERE id=?', [id]); }
  static create(coupon) {
    return db.execute('INSERT INTO coupons(code,discount_type,discount_value,minimum_order,usage_limit,starts_at,expires_at,is_active) VALUES(?,?,?,?,?,?,?,?)', [coupon.code, coupon.discount_type, coupon.discount_value, coupon.minimum_order || 0, coupon.usage_limit || null, coupon.starts_at || null, coupon.expires_at || null, coupon.is_active !== false]);
  }
  static update(id, coupon) {
    return db.execute('UPDATE coupons SET code=?,discount_type=?,discount_value=?,minimum_order=?,usage_limit=?,expires_at=?,is_active=? WHERE id=?', [coupon.code, coupon.discount_type, coupon.discount_value, coupon.minimum_order || 0, coupon.usage_limit || null, coupon.expires_at || null, coupon.is_active !== false, id]);
  }
  static delete(id) { return db.execute('DELETE FROM coupons WHERE id=?', [id]); }
}

module.exports = Coupon;
