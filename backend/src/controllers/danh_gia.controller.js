const db = require('../config/ket_noi_co_so_du_lieu');

async function listByProduct(req, res, next) {
  try {
    const productId = Number(req.params.productId);
    if (!Number.isSafeInteger(productId) || productId < 1) {
      return res.status(400).json({ success: false, code: 'INVALID_PRODUCT_ID', message: 'Ma san pham khong hop le.' });
    }
    const [rows] = await db.execute(
      "SELECT r.*,u.name user_name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.product_id=? AND r.status='approved' ORDER BY r.created_at DESC",
      [productId]
    );
    return res.json(rows);
  } catch (error) { return next(error); }
}

async function eligibleOrders(req, res, next) {
  try {
    const productId = Number(req.params.productId);
    if (!Number.isSafeInteger(productId) || productId < 1) {
      return res.status(400).json({ success: false, code: 'INVALID_PRODUCT_ID', message: 'Mã sản phẩm không hợp lệ.' });
    }
    const [rows] = await db.execute(`
      SELECT o.id, o.created_at
      FROM orders o
      WHERE o.user_id=? AND o.status='completed'
        AND EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id=o.id AND oi.product_id=?)
        AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.order_id=o.id)
      ORDER BY o.created_at DESC`, [req.user.id, productId]);
    return res.json(rows);
  } catch (error) { return next(error); }
}

async function create(req, res, next) {
  let connection;
  try {
    const productId = Number(req.body.product_id ?? req.body.productId);
    const orderId = Number(req.body.order_id ?? req.body.orderId);
    const rating = Number(req.body.rating);
    const comment = req.body.comment == null ? null : req.body.comment;
    if (!Number.isSafeInteger(productId) || productId < 1 || !Number.isSafeInteger(orderId) || orderId < 1) {
      return res.status(400).json({ success: false, code: 'INVALID_REVIEW_TARGET', message: 'Ma san pham hoac don hang khong hop le.' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, code: 'INVALID_RATING', message: 'Diem danh gia phai la so nguyen tu 1 den 5.' });
    }
    if (comment !== null && (typeof comment !== 'string' || comment.length > 5000)) {
      return res.status(400).json({ success: false, code: 'INVALID_COMMENT', message: 'Noi dung danh gia phai la chuoi toi da 5000 ky tu.' });
    }
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [orders] = await connection.execute("SELECT id FROM orders WHERE id=? AND user_id=? AND status='completed' FOR UPDATE", [orderId, req.user.id]);
    if (!orders.length) {
      await connection.rollback();
      return res.status(403).json({ success: false, code: 'ORDER_NOT_REVIEWABLE', message: 'Chi co the danh gia san pham trong don hang da hoan thanh cua ban.' });
    }
    const [existingReviews] = await connection.execute('SELECT id FROM reviews WHERE order_id=? LIMIT 1', [orderId]);
    if (existingReviews.length) {
      await connection.rollback();
      return res.status(409).json({ success: false, code: 'ORDER_ALREADY_REVIEWED', message: 'Don hang nay da duoc danh gia. Moi don hang chi gui duoc mot danh gia.' });
    }
    const [items] = await connection.execute('SELECT id FROM order_items WHERE order_id=? AND product_id=?', [orderId, productId]);
    if (!items.length) {
      await connection.rollback();
      return res.status(400).json({ success: false, code: 'PRODUCT_NOT_IN_ORDER', message: 'San pham khong thuoc don hang nay.' });
    }
    await connection.execute('INSERT INTO reviews(user_id,product_id,order_id,rating,comment) VALUES(?,?,?,?,?)', [req.user.id, productId, orderId, rating, comment?.trim() || null]);
    await connection.commit();
    return res.status(201).json({ success: true, message: 'Da gui danh gia.' });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    return next(error);
  } finally {
    connection?.release();
  }
}

module.exports = { listByProduct, eligibleOrders, create };
