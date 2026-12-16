const Cart = require('../models/GioHang');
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
    const productId = Number(req.body.productId ?? req.body.product_id);
    const quantity = Number(req.body.quantity ?? 1);
    if (!Number.isSafeInteger(productId) || productId < 1) {
      return res.status(400).json({ success: false, code: 'INVALID_PRODUCT_ID', message: 'Ma san pham khong hop le.' });
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return res.status(400).json({ success: false, code: 'INVALID_QUANTITY', message: 'So luong phai la so nguyen lon hon 0.' });
    }
    const [products] = await db.execute('SELECT stock FROM products WHERE id=? AND is_active=TRUE', [productId]);
    if (!products.length) return res.status(404).json({ success: false, code: 'PRODUCT_NOT_FOUND', message: 'San pham khong ton tai hoac da ngung ban.' });
    if (quantity > products[0].stock) return res.status(400).json({ success: false, code: 'STOCK_LIMIT_EXCEEDED', message: 'So luong vuot qua ton kho.' });
    const cart = await Cart.getOrCreate(req.user.id);
    const [existingRows] = await db.execute('SELECT quantity FROM cart_items WHERE cart_id=? AND product_id=?', [cart.id, productId]);
    const existingQuantity = existingRows.length ? Number(existingRows[0].quantity) : 0;
    if (existingQuantity + quantity > products[0].stock) {
      return res.status(400).json({ success: false, code: 'STOCK_LIMIT_EXCEEDED', message: 'Tong so luong trong gio vuot qua ton kho.' });
    }
    await Cart.add(cart.id, productId, quantity);
    return res.status(201).json({ success: true, message: 'Da them vao gio hang.' });
  } catch (error) { next(error); }
}

async function update(req, res, next) {
  try {
    const itemId = Number(req.params.id);
    const quantity = Number(req.body.quantity);
    if (!Number.isSafeInteger(itemId) || itemId < 1) {
      return res.status(400).json({ success: false, code: 'INVALID_CART_ITEM_ID', message: 'Ma san pham trong gio khong hop le.' });
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return res.status(400).json({ success: false, code: 'INVALID_QUANTITY', message: 'So luong phai la so nguyen lon hon 0.' });
    }
    const [rows] = await Cart.findItemOwnership(itemId, req.user.id);
    if (!rows.length) return res.status(404).json({ success: false, code: 'CART_ITEM_NOT_FOUND', message: 'San pham khong co trong gio.' });
    if (quantity > rows[0].stock) return res.status(400).json({ success: false, code: 'STOCK_LIMIT_EXCEEDED', message: 'So luong vuot qua ton kho.' });
    await Cart.updateItem(itemId, quantity);
    return res.json({ success: true, message: 'Da cap nhat gio hang.' });
  } catch (error) { next(error); }
}

async function remove(req, res, next) {
  try { await Cart.deleteItem(req.params.id, req.user.id); res.json({ message: 'Đã xóa khỏi giỏ hàng.' }); } catch (error) { next(error); }
}

module.exports = { list, add, update, remove };
