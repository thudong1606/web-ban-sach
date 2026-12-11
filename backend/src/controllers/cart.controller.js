const Cart = require('../models/Cart');
const db = require('../config/ket_noi_co_so_du_lieu');

async function list(req, res, next) {
  try {
    const cart = await Cart.getOrCreate(req.user.id);
    const items = await Cart.getItems(cart.id);
    const subtotal = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    res.json({ items, subtotal });
  } catch (error) { next(error); }
}

async function add(req, res, next) {
  try {
    const quantity = Number(req.body.quantity || 1);
    if (quantity < 1)
       return res.status(400).json({ message: 'Số lượng không hợp lệ.' });
    const [products] = await db.execute('SELECT stock FROM products WHERE id=? AND is_active=TRUE', [req.body.productId]);
    if (!products.length) 
      return res.status(404).json({ message: 'Sản phẩm không tồn tại.' });
    if (quantity > products[0].stock) return res.status(400).json({ message: 'Số lượng vượt quá tồn kho.' });
    const cart = await Cart.getOrCreate(req.user.id);
    const [existingRows] = await db.execute('SELECT quantity FROM cart_items WHERE cart_id=? AND product_id=?', [cart.id, req.body.productId]);
    const existingQuantity = existingRows.length ? Number(existingRows[0].quantity) : 0;
    if (existingQuantity + quantity > products[0].stock) {
      return res.status(400).json({ success: false, statusCode: 400, message: 'Tổng số lượng trong giỏ đã vượt quá tồn kho.', code: 'STOCK_LIMIT_EXCEEDED' });
    }
    await Cart.add(cart.id, req.body.productId, quantity);
    res.status(201).json({
      success: true,
      statusCode: 201,
      message: 'Đã thêm vào giỏ hàng.' });
  } catch (error) { next(error); }
}

async function update(req, res, next) {
  try {
    const quantity = Number(req.body.quantity);
    if (quantity < 1) return res.status(400).json({ message: 'Số lượng tối thiểu là 1.' });
    const [rows] = await Cart.findItemOwnership(req.params.id, req.user.id);
    if (!rows.length) return res.status(404).json({ message: 'Sản phẩm không có trong giỏ.' });
    if (quantity > rows[0].stock) return res.status(400).json({ message: 'Số lượng vượt quá tồn kho.' });
    await Cart.updateItem(req.params.id, quantity);
    res.json({ message: 'Đã cập nhật giỏ hàng.' });
  } catch (error) { next(error); }
}

async function remove(req, res, next) {
  try { await Cart.deleteItem(req.params.id, req.user.id); res.json({ message: 'Đã xóa khỏi giỏ hàng.' }); } catch (error) { next(error); }
}

module.exports = { list, add, update, remove };
