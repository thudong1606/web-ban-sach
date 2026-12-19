const db = require('../config/ket_noi_co_so_du_lieu');

class Order {
  static findCart(userId) { return db.execute('SELECT id FROM carts WHERE user_id=?', [userId]); }
  static findCartItems(cartId) {
    return db.execute('SELECT ci.product_id,ci.quantity,p.name,p.price,p.stock FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=?', [cartId]);
  }
  static findCoupon(code) {
    return db.execute(`SELECT * FROM coupons WHERE code=? AND is_active=TRUE AND (starts_at IS NULL OR starts_at<=NOW()) AND (expires_at IS NULL OR expires_at>=NOW()) AND (usage_limit IS NULL OR used_count<usage_limit)`, [code]);
  }
  static findByUser(userId) {
    return db.execute(`SELECT o.*,
      (SELECT r.id FROM reviews r WHERE r.order_id=o.id LIMIT 1) review_id,
      (SELECT r.rating FROM reviews r WHERE r.order_id=o.id LIMIT 1) review_rating
      FROM orders o WHERE o.user_id=? ORDER BY o.created_at DESC`, [userId]);
  }
  static findAccessible(orderId, userId, role) {
    return db.execute('SELECT * FROM orders WHERE id=? AND (user_id=? OR ?="admin")', [orderId, userId, role]);
  }
  static findItems(orderId) { return db.execute('SELECT * FROM order_items WHERE order_id=?', [orderId]); }
  static findHistory(orderId) { return db.execute('SELECT h.*,u.name changed_by_name FROM order_status_history h LEFT JOIN users u ON u.id=h.changed_by WHERE h.order_id=? ORDER BY h.created_at,h.id', [orderId]); }
  static findAll() {
    return db.execute('SELECT o.*,u.name customer_name,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC');
  }
}

module.exports = Order;
