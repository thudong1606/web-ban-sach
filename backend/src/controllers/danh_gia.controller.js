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

async function create(req, res, next) {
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
    const [orders] = await db.execute("SELECT id FROM orders WHERE id=? AND user_id=? AND status='completed'", [orderId, req.user.id]);
    if (!orders.length) return res.status(403).json({ success: false, code: 'ORDER_NOT_REVIEWABLE', message: 'Chi co the danh gia san pham trong don hang da hoan thanh cua ban.' });
    const [items] = await db.execute('SELECT id FROM order_items WHERE order_id=? AND product_id=?', [orderId, productId]);
    if (!items.length) return res.status(400).json({ success: false, code: 'PRODUCT_NOT_IN_ORDER', message: 'San pham khong thuoc don hang nay.' });
    await db.execute('INSERT INTO reviews(user_id,product_id,order_id,rating,comment) VALUES(?,?,?,?,?)', [req.user.id, productId, orderId, rating, comment?.trim() || null]);
    return res.status(201).json({ success: true, message: 'Da gui danh gia.' });
  } catch (error) { return next(error); }
}

module.exports = { listByProduct, create };
