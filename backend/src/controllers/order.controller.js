const db = require('../config/ket_noi_co_so_du_lieu');
const Order = require('../models/Order');

const transitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  shipping: ['completed'],
  completed: [],
  cancelled: []
};
const paymentMethods = ['cod', 'bank_transfer', 'card'];

async function create(req, res, next) {
  let connection;
  try {
    const { shippingName, shippingPhone, shippingAddress, note, paymentMethod = 'cod', couponCode } = req.body;
    const idempotencyKey = String(req.get('Idempotency-Key') || req.body.idempotencyKey || '').trim();
    if (![shippingName, shippingPhone, shippingAddress].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ message: 'Vui lòng nhập tên, số điện thoại và địa chỉ giao hàng.' });
    }
    if (!paymentMethods.includes(paymentMethod)) return res.status(400).json({ message: 'Phương thức thanh toán không hợp lệ.' });
    if (idempotencyKey.length > 100) return res.status(400).json({ message: 'Idempotency key tối đa 100 ký tự.' });

    connection = await db.getConnection();
    await connection.beginTransaction();
    if (idempotencyKey) {
      const [existing] = await connection.execute('SELECT id,total,status FROM orders WHERE user_id=? AND idempotency_key=? FOR UPDATE', [req.user.id, idempotencyKey]);
      if (existing.length) {
        await connection.commit();
        return res.status(200).json({ ...existing[0], idempotent: true, message: 'Đơn hàng đã được tạo trước đó.' });
      }
    }

    const [carts] = await connection.execute('SELECT id FROM carts WHERE user_id=? FOR UPDATE', [req.user.id]);
    if (!carts.length) throw Object.assign(new Error('Giỏ hàng trống.'), { status: 400 });
    const [items] = await connection.execute(`SELECT ci.product_id,ci.quantity,p.name,p.price,p.original_price,p.promo_price,p.stock,p.is_active
      FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=? ORDER BY p.id FOR UPDATE`, [carts[0].id]);
    if (!items.length) throw Object.assign(new Error('Giỏ hàng trống.'), { status: 400 });
    for (const item of items) {
      if (!item.is_active) throw Object.assign(new Error(`Sản phẩm "${item.name}" đã ngừng kinh doanh.`), { status: 409 });
      if (item.quantity > item.stock) throw Object.assign(new Error(`Sản phẩm "${item.name}" không đủ tồn kho.`), { status: 409 });
    }

    const subtotal = items.reduce((sum, item) => sum + Number(item.promo_price || item.price) * Number(item.quantity), 0);
    let couponId = null;
    let discount = 0;
    if (couponCode) {
      const [coupons] = await connection.execute(`SELECT * FROM coupons WHERE code=? AND is_active=TRUE
        AND (starts_at IS NULL OR starts_at<=NOW()) AND (expires_at IS NULL OR expires_at>=NOW())
        AND (usage_limit IS NULL OR used_count<usage_limit) FOR UPDATE`, [String(couponCode).trim().toUpperCase()]);
      if (!coupons.length) throw Object.assign(new Error('Mã giảm giá không tồn tại, đã hết hạn hoặc hết lượt sử dụng.'), { status: 400 });
      const coupon = coupons[0];
      if (subtotal < Number(coupon.minimum_order)) throw Object.assign(new Error('Đơn hàng chưa đạt giá trị tối thiểu để dùng mã.'), { status: 400 });
      couponId = coupon.id;
      discount = coupon.discount_type === 'percent'
        ? subtotal * Number(coupon.discount_value) / 100
        : Number(coupon.discount_value);
      discount = Math.min(discount, subtotal);
    }

    const shippingFee = subtotal >= 500000 ? 0 : 30000;
    const total = subtotal - discount + shippingFee;
    const [created] = await connection.execute(`INSERT INTO orders(user_id,coupon_id,shipping_name,shipping_phone,shipping_address,note,subtotal,discount_amount,shipping_fee,total,payment_method,idempotency_key)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`, [req.user.id, couponId, shippingName.trim(), shippingPhone.trim(), shippingAddress.trim(), note || null, subtotal, discount, shippingFee, total, paymentMethod, idempotencyKey || null]);

    for (const item of items) {
      const price = Number(item.promo_price || item.price);
      const [updated] = await connection.execute('UPDATE products SET stock=stock-?,sold_count=sold_count+? WHERE id=? AND is_active=TRUE AND stock>=?', [item.quantity, item.quantity, item.product_id, item.quantity]);
      if (!updated.affectedRows) throw Object.assign(new Error(`Tồn kho sản phẩm "${item.name}" vừa thay đổi, vui lòng thử lại.`), { status: 409 });
      await connection.execute('INSERT INTO order_items(order_id,product_id,product_name,price,quantity) VALUES(?,?,?,?,?)', [created.insertId, item.product_id, item.name, price, item.quantity]);
    }
    await connection.execute('INSERT INTO payments(order_id,method,amount,status) VALUES(?,?,?,?)', [created.insertId, paymentMethod, total, 'pending']);
    await connection.execute('INSERT INTO order_status_history(order_id,from_status,to_status,changed_by,note) VALUES(?,NULL,?,?,?)', [created.insertId, 'pending', req.user.id, 'Đặt hàng']);
    if (couponId) await connection.execute('UPDATE coupons SET used_count=used_count+1 WHERE id=?', [couponId]);
    await connection.execute('DELETE FROM cart_items WHERE cart_id=?', [carts[0].id]);
    await connection.commit();
    return res.status(201).json({ id: created.insertId, total, status: 'pending', message: 'Đặt hàng thành công.' });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY' && req.get('Idempotency-Key')) {
      try {
        const [rows] = await db.execute('SELECT id,total,status FROM orders WHERE user_id=? AND idempotency_key=?', [req.user.id, req.get('Idempotency-Key')]);
        if (rows.length) return res.status(200).json({ ...rows[0], idempotent: true, message: 'Đơn hàng đã được tạo trước đó.' });
      } catch (lookupError) { return next(lookupError); }
    }
    return next(error);
  } finally {
    connection?.release();
  }
}

async function myOrders(req, res, next) {
  try { const [rows] = await Order.findByUser(req.user.id); res.json(rows); } catch (error) { next(error); }
}

async function detail(req, res, next) {
  try {
    const [rows] = await Order.findAccessible(req.params.id, req.user.id, req.user.role);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    const [[items], [history]] = await Promise.all([Order.findItems(req.params.id), Order.findHistory(req.params.id)]);
    res.json({ ...rows[0], items, history });
  } catch (error) { next(error); }
}

async function cancel(req, res, next) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT * FROM orders WHERE id=? AND user_id=? FOR UPDATE', [req.params.id, req.user.id]);
    if (!rows.length) throw Object.assign(new Error('Không tìm thấy đơn hàng.'), { status: 404 });
    const order = rows[0];
    if (!transitions[order.status]?.includes('cancelled')) throw Object.assign(new Error('Đơn hàng không thể hủy ở trạng thái hiện tại.'), { status: 409 });
    const [items] = await connection.execute('SELECT product_id,quantity FROM order_items WHERE order_id=?', [order.id]);
    for (const item of items) {
      if (item.product_id) await connection.execute('UPDATE products SET stock=stock+?,sold_count=GREATEST(sold_count-?,0) WHERE id=?', [item.quantity, item.quantity, item.product_id]);
    }
    await connection.execute("UPDATE orders SET status='cancelled' WHERE id=?", [order.id]);
    await connection.execute("UPDATE payments SET status='failed' WHERE order_id=? AND status='pending'", [order.id]);
    await connection.execute('INSERT INTO order_status_history(order_id,from_status,to_status,changed_by,note) VALUES(?,?,?,?,?)', [order.id, order.status, 'cancelled', req.user.id, req.body.note || 'Khách hàng hủy đơn']);
    await connection.commit();
    res.json({ message: 'Đã hủy đơn hàng.' });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
}

async function adminList(req, res, next) {
  try { const [rows] = await Order.findAll(); res.json(rows); } catch (error) { next(error); }
}

async function updateStatus(req, res, next) {
  const connection = await db.getConnection();
  try {
    const nextStatus = req.body.status;
    if (!Object.hasOwn(transitions, nextStatus)) return res.status(400).json({ message: 'Trạng thái không hợp lệ.' });
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT * FROM orders WHERE id=? FOR UPDATE', [req.params.id]);
    if (!rows.length) throw Object.assign(new Error('Không tìm thấy đơn hàng.'), { status: 404 });
    const order = rows[0];
    if (!transitions[order.status].includes(nextStatus)) throw Object.assign(new Error(`Không thể chuyển đơn từ ${order.status} sang ${nextStatus}.`), { status: 409 });
    if (nextStatus === 'cancelled') {
      const [items] = await connection.execute('SELECT product_id,quantity FROM order_items WHERE order_id=?', [order.id]);
      for (const item of items) if (item.product_id) await connection.execute('UPDATE products SET stock=stock+?,sold_count=GREATEST(sold_count-?,0) WHERE id=?', [item.quantity, item.quantity, item.product_id]);
      await connection.execute("UPDATE payments SET status='failed' WHERE order_id=? AND status='pending'", [order.id]);
    }
    await connection.execute('UPDATE orders SET status=? WHERE id=?', [nextStatus, order.id]);
    await connection.execute('INSERT INTO order_status_history(order_id,from_status,to_status,changed_by,note) VALUES(?,?,?,?,?)', [order.id, order.status, nextStatus, req.user.id, req.body.note || null]);
    await connection.commit();
    res.json({ message: 'Cập nhật trạng thái thành công.' });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
}

async function remove(req, res, next) {
  try { return res.status(409).json({ message: 'Đơn hàng là dữ liệu lịch sử; hãy hủy đơn thay vì xóa.' }); } catch (error) { next(error); }
}

module.exports = { create, myOrders, detail, cancel, adminList, updateStatus, remove };
