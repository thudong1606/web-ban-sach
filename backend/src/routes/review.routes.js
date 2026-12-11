const express = require('express');
const db = require('../config/ket_noi_co_so_du_lieu');
const auth = require('../middleware/auth');

const router = express.Router();
router.get('/product/:productId', async (req, res, next) => {
  try { const [rows] = await db.execute(`SELECT r.*,u.name user_name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.product_id=? AND r.status='approved' ORDER BY r.created_at DESC`, [req.params.productId]); res.json(rows); } catch (error) { next(error); }
});
router.post('/', auth('customer'), async (req, res, next) => {
  try {
    const { product_id, order_id, rating, comment } = req.body;
    if (!product_id || !order_id || !rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Thiếu thông tin đánh giá.' });
    const [orders] = await db.execute("SELECT id FROM orders WHERE id=? AND user_id=? AND status='completed'", [order_id, req.user.id]);
    if (!orders.length) return res.status(403).json({ message: 'Chỉ có thể đánh giá sản phẩm trong đơn hàng đã hoàn thành.' });
    const [items] = await db.execute('SELECT id FROM order_items WHERE order_id=? AND product_id=?', [order_id, product_id]);
    if (!items.length) return res.status(400).json({ message: 'Sản phẩm không thuộc đơn hàng này.' });
    await db.execute('INSERT INTO reviews(user_id,product_id,order_id,rating,comment) VALUES(?,?,?,?,?)', [req.user.id, product_id, order_id, rating, comment || null]);
    res.status(201).json({ message: 'Đã gửi đánh giá.' });
  } catch (error) { next(error); }
});
module.exports = router;
