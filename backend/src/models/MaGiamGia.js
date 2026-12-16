const db = require('../config/ket_noi_co_so_du_lieu');

class Coupon {
  static findAll() {
    return db.query(
      `SELECT c.*, cat.name AS category_name,
        (SELECT COUNT(*) FROM orders o WHERE o.coupon_id = c.id AND o.status <> 'cancelled') AS order_count,
        (SELECT COALESCE(SUM(o.discount_amount), 0) FROM orders o WHERE o.coupon_id = c.id AND o.status <> 'cancelled') AS total_discount_given,
        (SELECT COALESCE(SUM(o.total), 0) FROM orders o WHERE o.coupon_id = c.id AND o.status <> 'cancelled') AS total_revenue
       FROM coupons c
       LEFT JOIN categories cat ON cat.id = c.applicable_category_id
       ORDER BY c.created_at DESC`
    );
  }
  static findById(id) {
    return db.execute('SELECT * FROM coupons WHERE id=?', [id]);
  }
  static create(coupon) {
    return db.execute(
      'INSERT INTO coupons(code,name,description,discount_type,discount_value,minimum_order,max_discount,applicable_category_id,usage_limit,starts_at,expires_at,is_active) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
      [
        String(coupon.code).trim().toUpperCase(),
        coupon.name || null,
        coupon.description || null,
        coupon.discount_type,
        Number(coupon.discount_value),
        Number(coupon.minimum_order || 0),
        coupon.max_discount ? Number(coupon.max_discount) : null,
        coupon.applicable_category_id ? Number(coupon.applicable_category_id) : null,
        coupon.usage_limit ? Number(coupon.usage_limit) : null,
        coupon.starts_at || null,
        coupon.expires_at || null,
        coupon.is_active !== false
      ]
    );
  }
  static update(id, coupon) {
    return db.execute(
      'UPDATE coupons SET code=?,name=?,description=?,discount_type=?,discount_value=?,minimum_order=?,max_discount=?,applicable_category_id=?,usage_limit=?,starts_at=?,expires_at=?,is_active=? WHERE id=?',
      [
        String(coupon.code).trim().toUpperCase(),
        coupon.name || null,
        coupon.description || null,
        coupon.discount_type,
        Number(coupon.discount_value),
        Number(coupon.minimum_order || 0),
        coupon.max_discount ? Number(coupon.max_discount) : null,
        coupon.applicable_category_id ? Number(coupon.applicable_category_id) : null,
        coupon.usage_limit ? Number(coupon.usage_limit) : null,
        coupon.starts_at || null,
        coupon.expires_at || null,
        coupon.is_active !== false,
        id
      ]
    );
  }
  static delete(id) {
    return db.execute('DELETE FROM coupons WHERE id=?', [id]);
  }
}

module.exports = Coupon;
