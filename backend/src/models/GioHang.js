const db = require('../config/ket_noi_co_so_du_lieu');

class Cart {
  static async getOrCreate(userId) {
    const [rows] = await db.execute('SELECT * FROM carts WHERE user_id=?', [userId]);
    if (rows.length) return rows[0];
    const [result] = await db.execute('INSERT INTO carts(user_id) VALUES (?)', [userId]);
    return { id: result.insertId, user_id: userId };
  }
  static async getItems(cartId) {
    const [rows] = await db.execute(`SELECT ci.id,ci.quantity,p.id product_id,p.name,p.slug,p.price,p.stock,
      (SELECT image_url FROM product_images pi WHERE pi.product_id=p.id ORDER BY is_primary DESC LIMIT 1) image_url
      FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=?`, [cartId]);
    return rows;
  }
  static add(cartId, productId, quantity) {
    return db.execute('INSERT INTO cart_items(cart_id,product_id,quantity) VALUES(?,?,?) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)', [cartId, productId, quantity]);
  }
  static findItemOwnership(itemId, userId) {
    return db.execute(`SELECT ci.id,p.stock FROM cart_items ci JOIN carts c ON c.id=ci.cart_id JOIN products p ON p.id=ci.product_id WHERE ci.id=? AND c.user_id=?`, [itemId, userId]);
  }
  static updateItem(itemId, quantity) {
    return db.execute('UPDATE cart_items SET quantity=? WHERE id=?', [quantity, itemId]);
  }
  static deleteItem(itemId, userId) {
    return db.execute('DELETE ci FROM cart_items ci JOIN carts c ON c.id=ci.cart_id WHERE ci.id=? AND c.user_id=?', [itemId, userId]);
  }
}

module.exports = Cart;
