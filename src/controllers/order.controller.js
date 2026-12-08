const db = require('../config/database');
const Order = require('../models/Order');

const allowedStatuses = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];

async function create(req, res, next) {
  const connection = await db.getConnection();
  try {
    const { shippingName, shippingPhone, shippingAddress, note, paymentMethod = 'cod', couponCode } = req.body;
    if (!shippingName || !shippingPhone || !shippingAddress) {
      return res.status(400).json({ message: 'Thiếu thông tin giao hàng.' });
    }

    await connection.beginTransaction();
    const [carts] = await connection.execute('SELECT id FROM carts WHERE user_id=?', [req.user.id]);
    if (!carts.length) throw Object.assign(new Error('Giỏ hàng trống.'), { status: 400 });

    const [items] = await connection.execute('SELECT ci.product_id,ci.quantity,p.name,p.price,p.stock FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=?', [carts[0].id]);
    if (!items.length) throw Object.assign(new Error('Giỏ hàng trống.'), { status: 400 });

    for (const item of items) {
      if (item.quantity > item.stock) throw Object.assign(new Error(`Sản phẩm "${item.name}" không đủ tồn kho.`), { status: 400 });
    }

    const subtotal = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    let couponId = null;
    let discount = 0;

    if (couponCode) {
      const [coupons] = await connection.execute(`SELECT * FROM coupons WHERE code=? AND is_active=TRUE
        AND (starts_at IS NULL OR starts_at<=NOW()) AND (expires_at IS NULL OR expires_at>=NOW())
        AND (usage_limit IS NULL OR used_count<usage_limit)`, [couponCode]);
      if (coupons.length && subtotal >= Number(coupons[0].minimum_order)) {
        const coupon = coupons[0];
        couponId = coupon.id;
        discount = coupon.discount_type === 'percent'
          ? subtotal * Number(coupon.discount_value) / 100
          : Math.min(Number(coupon.discount_value), subtotal);
      }
    }

    const shippingFee = subtotal >= 500000 ? 0 : 30000;
    const total = subtotal - discount + shippingFee;
    const [created] = await connection.execute(`INSERT INTO orders(user_id,coupon_id,shipping_name,shipping_phone,shipping_address,note,subtotal,discount_amount,shipping_fee,total,payment_method)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`, [req.user.id, couponId, shippingName, shippingPhone, shippingAddress, note || null, subtotal, discount, shippingFee, total, paymentMethod]);

    for (const item of items) {
      await connection.execute('INSERT INTO order_items(order_id,product_id,product_name,price,quantity) VALUES(?,?,?,?,?)', [created.insertId, item.product_id, item.name, item.price, item.quantity]);
      await connection.execute('UPDATE products SET stock=stock-?,sold_count=sold_count+? WHERE id=?', [item.quantity, item.quantity, item.product_id]);
    }

    await connection.execute('INSERT INTO payments(order_id,method,amount,status) VALUES(?,?,?,?)', [created.insertId, paymentMethod, total, 'pending']);
    if (couponId) await connection.execute('UPDATE coupons SET used_count=used_count+1 WHERE id=?', [couponId]);
    await connection.execute('DELETE FROM cart_items WHERE cart_id=?', [carts[0].id]);

    await connection.commit();
    res.status(201).json({ id: created.insertId, total, status: 'pending', message: 'Đặt hàng thành công.' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

async function myOrders(req, res, next) {
  try { const [rows] = await Order.findByUser(req.user.id); res.json(rows); } catch (error) { next(error); }
}

async function detail(req, res, next) {
  try {
    const [rows] = await Order.findAccessible(req.params.id, req.user.id, req.user.role);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    const [items] = await Order.findItems(req.params.id);
    res.json({ ...rows[0], items });
  } catch (error) { next(error); }
}

async function cancel(req, res, next) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT * FROM orders WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    if (!['pending', 'confirmed'].includes(rows[0].status)) return res.status(400).json({ message: 'Đơn hàng không thể hủy ở trạng thái hiện tại.' });

    const [items] = await connection.execute('SELECT product_id,quantity FROM order_items WHERE order_id=?', [req.params.id]);
    for (const item of items) {
      await connection.execute('UPDATE products SET stock=stock+?,sold_count=GREATEST(sold_count-?,0) WHERE id=?', [item.quantity, item.quantity, item.product_id]);
    }
    await connection.execute("UPDATE orders SET status='cancelled' WHERE id=?", [req.params.id]);
    await connection.commit();
    res.json({ message: 'Đã hủy đơn hàng.' });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
}

async function adminList(req, res, next) {
  try { const [rows] = await Order.findAll(); res.json(rows); } catch (error) { next(error); }
}

async function updateStatus(req, res, next) {
  try {
    if (!allowedStatuses.includes(req.body.status)) return res.status(400).json({ message: 'Trạng thái không hợp lệ.' });
    await db.execute('UPDATE orders SET status=? WHERE id=?', [req.body.status, req.params.id]);
    res.json({ message: 'Cập nhật trạng thái thành công.' });
  } catch (error) { next(error); }
}

async function remove(req, res, next) {
  try {
    await db.execute('DELETE FROM orders WHERE id=?', [req.params.id]);
    res.json({ message: 'Đã xóa đơn hàng.' });
  } catch (error) { next(error); }
}

module.exports = { create, myOrders, detail, cancel, adminList, updateStatus, remove };
