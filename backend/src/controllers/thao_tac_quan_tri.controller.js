const db = require('../config/ket_noi_co_so_du_lieu');
const Order = require('../models/DonHang');

const orderTransitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  shipping: ['completed'],
  completed: [],
  cancelled: []
};

async function listOrders(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const status = String(req.query.status || '').trim();
    const paymentStatus = String(req.query.paymentStatus || '').trim();
    const where = [];
    const params = [];
    if (q) {
      where.push('(CAST(o.id AS CHAR) LIKE ? OR o.shipping_name LIKE ? OR o.shipping_phone LIKE ? OR u.email LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (status) { where.push('o.status=?'); params.push(status); }
    if (paymentStatus) { where.push('p.status=?'); params.push(paymentStatus); }
    const [rows] = await db.execute(
      `SELECT o.*,u.name customer_name,u.email customer_email,s.name assigned_staff_name,
        p.status payment_status,p.transaction_ref
       FROM orders o JOIN users u ON u.id=o.user_id
       LEFT JOIN users s ON s.id=o.assigned_staff_id
       LEFT JOIN payments p ON p.order_id=o.id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY o.created_at DESC`, params);
    res.json(rows);
  } catch (error) { next(error); }
}

async function orderDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.execute(
      `SELECT o.*,u.name customer_name,u.email customer_email,u.phone customer_phone,
        s.name assigned_staff_name,p.status payment_status,p.transaction_ref
       FROM orders o JOIN users u ON u.id=o.user_id
       LEFT JOIN users s ON s.id=o.assigned_staff_id
       LEFT JOIN payments p ON p.order_id=o.id WHERE o.id=?`, [id]);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    const [[items], [history]] = await Promise.all([Order.findItems(id), Order.findHistory(id)]);
    res.json({ ...rows[0], items, history });
  } catch (error) { next(error); }
}

async function updateOrderStatus(req, res, next) {
  let connection;
  try {
    const id = Number(req.params.id);
    const { status, note } = req.body;
    if (!Number.isSafeInteger(id) || id < 1 || !Object.hasOwn(orderTransitions, status) || (note != null && (typeof note !== 'string' || note.length > 500))) {
      return res.status(400).json({ success: false, code: 'INVALID_ORDER_STATUS_BODY', message: 'Trạng thái hoặc ghi chú không hợp lệ.' });
    }
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT * FROM orders WHERE id=? FOR UPDATE', [id]);
    if (!rows.length) throw Object.assign(new Error('Không tìm thấy đơn hàng.'), { status: 404 });
    const order = rows[0];
    if (!orderTransitions[order.status]?.includes(status)) throw Object.assign(new Error('Không thể chuyển trạng thái đơn hàng.'), { status: 409 });
    if (status === 'cancelled') {
      const [items] = await connection.execute('SELECT product_id,quantity FROM order_items WHERE order_id=?', [id]);
      for (const item of items) if (item.product_id) await connection.execute('UPDATE products SET stock=stock+? WHERE id=?', [item.quantity, item.product_id]);
      await connection.execute("UPDATE payments SET status='failed' WHERE order_id=? AND status='pending'", [id]);
    } else if (status === 'completed') {
      await connection.execute("UPDATE payments SET status='paid' WHERE order_id=? AND status='pending'", [id]);
    }
    await connection.execute('UPDATE orders SET status=? WHERE id=?', [status, id]);
    await connection.execute('INSERT INTO order_status_history(order_id,from_status,to_status,changed_by,note) VALUES(?,?,?,?,?)', [id, order.status, status, req.user.id, note || null]);
    await connection.commit();
    res.json({ success: true, message: 'Đã cập nhật trạng thái đơn hàng.' });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    next(error);
  } finally { connection?.release(); }
}

async function assignOrderStaff(req, res, next) {
  try {
    const orderId = Number(req.params.id);
    const staffId = req.body.staffId ? Number(req.body.staffId) : null;
    if (!Number.isSafeInteger(orderId) || orderId < 1 || (staffId != null && (!Number.isSafeInteger(staffId) || staffId < 1))) {
      return res.status(400).json({ success: false, code: 'INVALID_ORDER_ASSIGNMENT', message: 'Mã đơn hoặc nhân viên không hợp lệ.' });
    }
    if (staffId != null) {
      const [staff] = await db.execute("SELECT id FROM users WHERE id=? AND role IN ('staff','admin') AND is_active=TRUE", [staffId]);
      if (!staff.length) return res.status(404).json({ success: false, code: 'STAFF_NOT_FOUND', message: 'Không tìm thấy nhân viên đang hoạt động.' });
    }
    const [result] = await db.execute('UPDATE orders SET assigned_staff_id=? WHERE id=?', [staffId, orderId]);
    if (!result.affectedRows) return res.status(404).json({ success: false, code: 'ORDER_NOT_FOUND', message: 'Không tìm thấy đơn hàng.' });
    res.json({ success: true, message: 'Đã cập nhật nhân viên phụ trách.' });
  } catch (error) { next(error); }
}

async function updateOrderPayment(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { payment_status, transaction_ref } = req.body;
    if (!Number.isSafeInteger(id) || id < 1 || !['pending', 'paid', 'failed', 'refunded'].includes(payment_status)) {
      return res.status(400).json({ success: false, code: 'INVALID_PAYMENT_STATUS', message: 'Trạng thái thanh toán không hợp lệ.' });
    }
    const [result] = await db.execute('UPDATE payments SET status=?,transaction_ref=COALESCE(?,transaction_ref) WHERE order_id=?', [payment_status, transaction_ref || null, id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, code: 'PAYMENT_NOT_FOUND', message: 'Không tìm thấy thanh toán của đơn hàng.' });
    res.json({ success: true, message: 'Đã cập nhật trạng thái thanh toán.' });
  } catch (error) { next(error); }
}

async function listReviews(req, res, next) {
  try {
    const status = String(req.query.status || '').trim();
    const reported = req.query.reported === 'true';
    const where = [];
    const params = [];
    if (status) { where.push('r.status=?'); params.push(status); }
    if (reported) where.push('r.is_reported=TRUE');
    const [rows] = await db.execute(
      `SELECT r.*,u.name user_name,u.email user_email,p.name product_name,p.sku
       FROM reviews r JOIN users u ON u.id=r.user_id JOIN products p ON p.id=r.product_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY r.is_reported DESC,r.created_at DESC`, params);
    res.json(rows);
  } catch (error) { next(error); }
}

async function moderateReview(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status, report_status, moderation_note } = req.body;
    await db.execute(
      `UPDATE reviews SET status=COALESCE(?,status),report_status=COALESCE(?,report_status),
       is_reported=IF(? IN ('resolved','dismissed'),FALSE,is_reported),moderation_note=COALESCE(?,moderation_note)
       WHERE id=?`,
      [['pending', 'approved', 'hidden'].includes(status) ? status : null,
       ['none', 'pending', 'resolved', 'dismissed'].includes(report_status) ? report_status : null,
       report_status || '', moderation_note || null, id]);
    res.json({ success: true, message: 'Đã cập nhật đánh giá.' });
  } catch (error) { next(error); }
}

async function replyReview(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { admin_reply } = req.body;
    await db.execute('UPDATE reviews SET admin_reply=?,replied_by=?,replied_at=NOW() WHERE id=?', [admin_reply || null, req.user.id, id]);
    res.json({ success: true, message: 'Đã lưu phản hồi đánh giá.' });
  } catch (error) { next(error); }
}

async function reports(req, res, next) {
  try {
    const from = req.query.from || '2020-01-01';
    const to = req.query.to || '2099-12-31';
    const [[revenueByDate], [orderStats], [bestsellers], [inventorySummary], [topCustomers], [promotionEffectiveness]] = await Promise.all([
      db.execute("SELECT DATE_FORMAT(created_at,'%Y-%m-%d') date,COUNT(*) orders,COALESCE(SUM(subtotal),0) gross_sales,COALESCE(SUM(discount_amount),0) discounts,COALESCE(SUM(total),0) net_revenue FROM orders WHERE status<>'cancelled' AND DATE(created_at) BETWEEN ? AND ? GROUP BY DATE(created_at) ORDER BY date DESC LIMIT 60", [from, to]),
      db.execute('SELECT status,payment_method,COUNT(*) count,COALESCE(SUM(total),0) total FROM orders WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY status,payment_method', [from, to]),
      db.execute("SELECT p.id,p.name,p.sku,p.price,COALESCE(SUM(oi.quantity),0) qty_sold,COALESCE(SUM(oi.price*oi.quantity),0) revenue FROM products p JOIN order_items oi ON oi.product_id=p.id JOIN orders o ON o.id=oi.order_id WHERE o.status<>'cancelled' AND DATE(o.created_at) BETWEEN ? AND ? GROUP BY p.id ORDER BY qty_sold DESC LIMIT 15", [from, to]),
      db.query('SELECT COUNT(*) sku_count,COALESCE(SUM(stock),0) total_units,COALESCE(SUM(stock*price),0) total_retail_value,SUM(stock=0) out_of_stock_count FROM products WHERE is_active=TRUE'),
      db.execute("SELECT u.id,u.name,u.email,u.phone,COUNT(o.id) order_count,COALESCE(SUM(CASE WHEN o.status<>'cancelled' THEN o.total ELSE 0 END),0) total_spent,MAX(o.created_at) last_order_at FROM users u LEFT JOIN orders o ON o.user_id=u.id AND DATE(o.created_at) BETWEEN ? AND ? WHERE u.role='customer' GROUP BY u.id ORDER BY total_spent DESC LIMIT 20", [from, to]),
      db.execute("SELECT c.id,c.code,c.name,c.discount_type,c.discount_value,c.used_count,c.usage_limit,COUNT(o.id) orders_count,COALESCE(SUM(o.discount_amount),0) total_discount,COALESCE(SUM(o.total),0) total_revenue FROM coupons c LEFT JOIN orders o ON o.coupon_id=c.id AND o.status<>'cancelled' AND DATE(o.created_at) BETWEEN ? AND ? GROUP BY c.id ORDER BY orders_count DESC,c.created_at DESC", [from, to])
    ]);
    res.json({ range: { from, to }, revenueByDate, orderStats, bestsellers, inventorySummary: inventorySummary[0], topCustomers, promotionEffectiveness });
  } catch (error) { next(error); }
}

module.exports = { listOrders, orderDetail, updateOrderStatus, assignOrderStaff, updateOrderPayment, listReviews, moderateReview, replyReview, reports };
