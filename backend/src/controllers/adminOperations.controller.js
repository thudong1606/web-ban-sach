const db = require('../config/ket_noi_co_so_du_lieu');
const Order = require('../models/Order');
const { logActivity } = require('../utils/activityLogger');

const orderTransitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  shipping: ['completed'],
  completed: [],
  cancelled: []
};

// ==========================================
// F. QUẢN LÝ ĐƠN HÀNG
// ==========================================

async function listOrders(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const status = String(req.query.status || '').trim();
    const paymentStatus = String(req.query.paymentStatus || '').trim();
    const returnStatus = String(req.query.returnStatus || '').trim();
    const where = [];
    const params = [];

    if (q) {
      where.push('(CAST(o.id AS CHAR) LIKE ? OR o.shipping_name LIKE ? OR o.shipping_phone LIKE ? OR u.email LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (status) { where.push('o.status = ?'); params.push(status); }
    if (paymentStatus) { where.push('p.status = ?'); params.push(paymentStatus); }
    if (returnStatus) { where.push('o.return_status = ?'); params.push(returnStatus); }

    const sql = `SELECT o.*, u.name AS customer_name, u.email AS customer_email,
      s.name AS assigned_staff_name,
      p.status AS payment_status, p.transaction_ref
      FROM orders o
      JOIN users u ON u.id = o.user_id
      LEFT JOIN users s ON s.id = o.assigned_staff_id
      LEFT JOIN payments p ON p.order_id = o.id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY o.created_at DESC`;
    const [rows] = await db.execute(sql, params);
    res.json(rows);
  } catch (error) { next(error); }
}

async function orderDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.execute(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
        s.name AS assigned_staff_name, p.status AS payment_status, p.transaction_ref
       FROM orders o
       JOIN users u ON u.id = o.user_id
       LEFT JOIN users s ON s.id = o.assigned_staff_id
       LEFT JOIN payments p ON p.order_id = o.id
       WHERE o.id = ?`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    const [[items], [history]] = await Promise.all([Order.findItems(id), Order.findHistory(id)]);
    res.json({ ...rows[0], items, history });
  } catch (error) { next(error); }
}

async function updateOrderStatus(req, res, next) {
  const connection = await db.getConnection();
  try {
    const id = Number(req.params.id);
    const { status, note } = req.body;
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT * FROM orders WHERE id=? FOR UPDATE', [id]);
    if (!rows.length) throw Object.assign(new Error('Không tìm thấy đơn hàng.'), { status: 404 });
    const order = rows[0];
    if (!orderTransitions[order.status]?.includes(status)) {
      throw Object.assign(new Error(`Không thể chuyển từ "${order.status}" sang "${status}".`), { status: 409 });
    }
    if (status === 'cancelled') {
      const [items] = await connection.execute('SELECT product_id, quantity FROM order_items WHERE order_id=?', [id]);
      for (const item of items) {
        if (item.product_id) {
          await connection.execute('UPDATE products SET stock=stock+?, sold_count=GREATEST(sold_count-?,0) WHERE id=?', [item.quantity, item.quantity, item.product_id]);
        }
      }
      await connection.execute("UPDATE payments SET status='failed' WHERE order_id=? AND status='pending'", [id]);
    } else if (status === 'completed') {
      await connection.execute("UPDATE payments SET status='paid' WHERE order_id=? AND status='pending'", [id]);
    }
    await connection.execute('UPDATE orders SET status=? WHERE id=?', [status, id]);
    await connection.execute(
      'INSERT INTO order_status_history(order_id,from_status,to_status,changed_by,note) VALUES(?,?,?,?,?)',
      [id, order.status, status, req.user.id, note || null]
    );
    await connection.commit();
    await logActivity(req.user.id, 'UPDATE_ORDER_STATUS', 'order', id, `${order.status} -> ${status}`);
    res.json({ message: 'Cập nhật trạng thái đơn hàng thành công.' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

async function assignOrderStaff(req, res, next) {
  try {
    const id = Number(req.params.id);
    const staffId = req.body.staffId ? Number(req.body.staffId) : null;
    await db.execute('UPDATE orders SET assigned_staff_id=? WHERE id=?', [staffId, id]);
    await logActivity(req.user.id, 'ASSIGN_ORDER_STAFF', 'order', id, `Nhân viên ID: ${staffId || 'Chưa phân công'}`);
    res.json({ message: 'Đã phân công nhân viên xử lý đơn hàng.' });
  } catch (error) { next(error); }
}

async function updateOrderPayment(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { payment_status, transaction_ref } = req.body;
    if (!['pending', 'paid', 'failed', 'refunded'].includes(payment_status)) {
      return res.status(400).json({ message: 'Trạng thái thanh toán không hợp lệ.' });
    }
    await db.execute('UPDATE payments SET status=?, transaction_ref=COALESCE(?, transaction_ref) WHERE order_id=?', [payment_status, transaction_ref || null, id]);
    await logActivity(req.user.id, 'UPDATE_PAYMENT_STATUS', 'order', id, `Thanh toán: ${payment_status}`);
    res.json({ message: 'Đã cập nhật trạng thái thanh toán.' });
  } catch (error) { next(error); }
}

async function handleOrderReturn(req, res, next) {
  const connection = await db.getConnection();
  try {
    const id = Number(req.params.id);
    const { return_status, refund_status, refund_amount, return_reason } = req.body;
    await connection.beginTransaction();
    const [orders] = await connection.execute('SELECT * FROM orders WHERE id=? FOR UPDATE', [id]);
    if (!orders.length) throw Object.assign(new Error('Không tìm thấy đơn hàng.'), { status: 404 });

    const nextReturn = ['none', 'requested', 'approved', 'rejected', 'completed'].includes(return_status) ? return_status : orders[0].return_status;
    const nextRefund = ['none', 'pending', 'approved', 'rejected', 'refunded'].includes(refund_status) ? refund_status : orders[0].refund_status;
    const amount = refund_amount != null ? Number(refund_amount) : Number(orders[0].refund_amount || orders[0].total);

    await connection.execute(
      'UPDATE orders SET return_status=?, return_reason=COALESCE(?, return_reason), refund_status=?, refund_amount=? WHERE id=?',
      [nextReturn, return_reason || null, nextRefund, amount, id]
    );
    if (nextRefund === 'refunded' || nextRefund === 'approved') {
      await connection.execute("UPDATE payments SET status='refunded' WHERE order_id=?", [id]);
    }
    await connection.commit();
    await logActivity(req.user.id, 'HANDLE_ORDER_RETURN', 'order', id, `Hoàn trả: ${nextReturn}, Hoàn tiền: ${nextRefund}`);
    res.json({ message: 'Đã cập nhật xử lý hoàn trả / hoàn tiền.' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

// ==========================================
// G. QUẢN LÝ KHO
// ==========================================

async function listInventory(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const filter = String(req.query.filter || '').trim();
    const where = [];
    const params = [];
    if (q) {
      where.push('(p.name LIKE ? OR p.sku LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
    if (filter === 'low') where.push('p.stock > 0 AND p.stock <= p.low_stock_threshold');
    if (filter === 'out') where.push('p.stock = 0');

    const [rows] = await db.execute(
      `SELECT p.id, p.name, p.sku, p.price, p.cost_price, p.stock, p.low_stock_threshold, p.sold_count, p.is_active,
        c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY p.stock ASC, p.name ASC`,
      params
    );
    res.json(rows);
  } catch (error) { next(error); }
}

async function createInventoryTransaction(req, res, next) {
  const connection = await db.getConnection();
  try {
    const { product_id, type, quantity, unit_cost, note } = req.body;
    if (!product_id || !['import', 'export', 'adjustment', 'stocktake'].includes(type)) {
      return res.status(400).json({ message: 'Thiếu sản phẩm hoặc loại phiếu kho không hợp lệ.' });
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty)) return res.status(400).json({ message: 'Số lượng không hợp lệ.' });

    await connection.beginTransaction();
    const [products] = await connection.execute('SELECT id, name, stock, cost_price FROM products WHERE id=? FOR UPDATE', [product_id]);
    if (!products.length) throw Object.assign(new Error('Không tìm thấy sản phẩm.'), { status: 404 });

    const before = Number(products[0].stock);
    let after = before;
    let delta = 0;

    if (type === 'import') {
      if (qty <= 0) throw Object.assign(new Error('Số lượng nhập phải lớn hơn 0.'), { status: 400 });
      delta = qty;
      after = before + qty;
    } else if (type === 'export') {
      if (qty <= 0) throw Object.assign(new Error('Số lượng xuất phải lớn hơn 0.'), { status: 400 });
      if (qty > before) throw Object.assign(new Error('Số lượng xuất vượt quá tồn kho hiện tại.'), { status: 409 });
      delta = -qty;
      after = before - qty;
    } else if (type === 'stocktake') {
      if (qty < 0) throw Object.assign(new Error('Tồn kho kiểm kê không được âm.'), { status: 400 });
      after = qty;
      delta = after - before;
    } else if (type === 'adjustment') {
      delta = qty;
      after = before + qty;
      if (after < 0) throw Object.assign(new Error('Tồn kho sau điều chỉnh không được âm.'), { status: 400 });
    }

    const prefix = type === 'import' ? 'PN' : type === 'export' ? 'PX' : type === 'stocktake' ? 'KK' : 'DC';
    const slipCode = `${prefix}-${Date.now().toString().slice(-6)}`;

    await connection.execute(
      'UPDATE products SET stock=?, cost_price=COALESCE(?, cost_price) WHERE id=?',
      [after, unit_cost != null && unit_cost !== '' ? Number(unit_cost) : null, product_id]
    );
    await connection.execute(
      `INSERT INTO inventory_transactions (slip_code, product_id, type, quantity_change, stock_before, stock_after, unit_cost, note, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [slipCode, product_id, type, delta, before, after, unit_cost != null && unit_cost !== '' ? Number(unit_cost) : products[0].cost_price, note || null, req.user.id]
    );
    await connection.commit();
    await logActivity(req.user.id, `INVENTORY_${type.toUpperCase()}`, 'product', Number(product_id), `${slipCode}: ${before} -> ${after}`);
    res.status(201).json({ message: `Đã lập phiếu ${slipCode} thành công.`, slip_code: slipCode, stock_after: after });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

async function listInventoryTransactions(req, res, next) {
  try {
    const [rows] = await db.query(
      `SELECT it.*, p.name AS product_name, p.sku, u.name AS created_by_name
       FROM inventory_transactions it
       JOIN products p ON p.id = it.product_id
       LEFT JOIN users u ON u.id = it.created_by
       ORDER BY it.created_at DESC, it.id DESC
       LIMIT 100`
    );
    res.json(rows);
  } catch (error) { next(error); }
}

async function updateLowStockThreshold(req, res, next) {
  try {
    const { product_id, threshold } = req.body;
    const val = Math.max(0, Number(threshold || 0));
    if (product_id) {
      await db.execute('UPDATE products SET low_stock_threshold=? WHERE id=?', [val, product_id]);
    } else {
      await db.execute('UPDATE products SET low_stock_threshold=?', [val]);
    }
    await logActivity(req.user.id, 'UPDATE_STOCK_THRESHOLD', 'inventory', product_id || null, `Ngưỡng cảnh báo: ${val}`);
    res.json({ message: 'Đã cập nhật ngưỡng cảnh báo tồn kho.' });
  } catch (error) { next(error); }
}

// ==========================================
// I. QUẢN LÝ ĐÁNH GIÁ
// ==========================================

async function listReviews(req, res, next) {
  try {
    const status = String(req.query.status || '').trim();
    const reported = req.query.reported === 'true';
    const where = [];
    const params = [];
    if (status) { where.push('r.status = ?'); params.push(status); }
    if (reported) { where.push('r.is_reported = TRUE'); }

    const [rows] = await db.execute(
      `SELECT r.*, u.name AS user_name, u.email AS user_email, p.name AS product_name, p.sku
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN products p ON p.id = r.product_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY r.is_reported DESC, r.created_at DESC`,
      params
    );
    res.json(rows);
  } catch (error) { next(error); }
}

async function moderateReview(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status, report_status, moderation_note } = req.body;
    await db.execute(
      `UPDATE reviews SET status=COALESCE(?, status), report_status=COALESCE(?, report_status),
       is_reported=IF(? IN ('resolved','dismissed'), FALSE, is_reported),
       moderation_note=COALESCE(?, moderation_note) WHERE id=?`,
      [
        ['pending', 'approved', 'hidden'].includes(status) ? status : null,
        ['none', 'pending', 'resolved', 'dismissed'].includes(report_status) ? report_status : null,
        report_status || '',
        moderation_note || null,
        id
      ]
    );
    await logActivity(req.user.id, 'MODERATE_REVIEW', 'review', id, `Trạng thái: ${status || '-'}, Báo cáo: ${report_status || '-'}`);
    res.json({ message: 'Đã cập nhật kiểm duyệt đánh giá.' });
  } catch (error) { next(error); }
}

async function replyReview(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { admin_reply } = req.body;
    await db.execute('UPDATE reviews SET admin_reply=?, replied_by=?, replied_at=NOW() WHERE id=?', [admin_reply || null, req.user.id, id]);
    await logActivity(req.user.id, 'REPLY_REVIEW', 'review', id, admin_reply || '');
    res.json({ message: 'Đã lưu phản hồi đánh giá.' });
  } catch (error) { next(error); }
}

// ==========================================
// J. QUẢN LÝ NỘI DUNG WEBSITE
// ==========================================

async function getContent(req, res, next) {
  try {
    const [[sections], [banners]] = await Promise.all([
      db.query('SELECT * FROM site_contents ORDER BY id ASC'),
      db.query('SELECT * FROM banners ORDER BY sort_order ASC, id DESC')
    ]);
    res.json({ sections, banners });
  } catch (error) { next(error); }
}

async function updateContent(req, res, next) {
  try {
    const { key } = req.params;
    const { title, content, metadata } = req.body;
    await db.execute(
      `INSERT INTO site_contents (section_key, title, content, metadata, updated_by)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE title=VALUES(title), content=VALUES(content), metadata=VALUES(metadata), updated_by=VALUES(updated_by)`,
      [key, title || key, content || '', metadata ? JSON.stringify(metadata) : null, req.user.id]
    );
    await logActivity(req.user.id, 'UPDATE_SITE_CONTENT', 'site_content', null, `Cập nhật mục: ${key}`);
    res.json({ message: 'Đã lưu nội dung website.' });
  } catch (error) { next(error); }
}

async function createBanner(req, res, next) {
  try {
    const { title, subtitle, image_url, link_url, sort_order = 0, is_active = true } = req.body;
    if (!title || !image_url) return res.status(400).json({ message: 'Thiếu tiêu đề hoặc URL hình ảnh banner.' });
    const [result] = await db.execute(
      'INSERT INTO banners (title, subtitle, image_url, link_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [title, subtitle || null, image_url, link_url || null, Number(sort_order) || 0, is_active !== false]
    );
    await logActivity(req.user.id, 'CREATE_BANNER', 'banner', result.insertId, title);
    res.status(201).json({ id: result.insertId, message: 'Đã thêm banner.' });
  } catch (error) { next(error); }
}

async function updateBanner(req, res, next) {
  try {
    const { title, subtitle, image_url, link_url, sort_order = 0, is_active = true } = req.body;
    await db.execute(
      'UPDATE banners SET title=?, subtitle=?, image_url=?, link_url=?, sort_order=?, is_active=? WHERE id=?',
      [title, subtitle || null, image_url, link_url || null, Number(sort_order) || 0, is_active !== false, req.params.id]
    );
    await logActivity(req.user.id, 'UPDATE_BANNER', 'banner', Number(req.params.id), title);
    res.json({ message: 'Đã cập nhật banner.' });
  } catch (error) { next(error); }
}

async function deleteBanner(req, res, next) {
  try {
    await db.execute('DELETE FROM banners WHERE id=?', [req.params.id]);
    await logActivity(req.user.id, 'DELETE_BANNER', 'banner', Number(req.params.id));
    res.json({ message: 'Đã xóa banner.' });
  } catch (error) { next(error); }
}

async function getPublicContent(req, res, next) {
  try {
    const [[sections], [banners]] = await Promise.all([
      db.query('SELECT section_key, title, content, metadata FROM site_contents'),
      db.query('SELECT id, title, subtitle, image_url, link_url FROM banners WHERE is_active=TRUE ORDER BY sort_order ASC, id DESC')
    ]);
    const contentMap = {};
    for (const s of sections) contentMap[s.section_key] = s;
    res.json({ sections: contentMap, banners });
  } catch (error) { next(error); }
}

// ==========================================
// K. BÁO CÁO VÀ THỐNG KÊ
// ==========================================

async function reports(req, res, next) {
  try {
    const from = req.query.from || '2020-01-01';
    const to = req.query.to || '2099-12-31';

    const [
      [revenueRows],
      [profitRows],
      [orderStats],
      [bestsellers],
      [inventoryReport],
      [customerReport],
      [promotionReport]
    ] = await Promise.all([
      db.execute(
        `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS date, COUNT(*) AS orders,
          COALESCE(SUM(subtotal), 0) AS gross_sales,
          COALESCE(SUM(discount_amount), 0) AS discounts,
          COALESCE(SUM(total), 0) AS net_revenue
         FROM orders
         WHERE status <> 'cancelled' AND DATE(created_at) BETWEEN ? AND ?
         GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
         ORDER BY date DESC
         LIMIT 60`,
        [from, to]
      ),
      db.execute(
        `SELECT
          COALESCE(SUM(oi.price * oi.quantity), 0) AS item_revenue,
          COALESCE(SUM(COALESCE(p.cost_price, 0) * oi.quantity), 0) AS total_cost,
          COALESCE(SUM((oi.price - COALESCE(p.cost_price, 0)) * oi.quantity), 0) AS gross_profit
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         LEFT JOIN products p ON p.id = oi.product_id
         WHERE o.status <> 'cancelled' AND DATE(o.created_at) BETWEEN ? AND ?`,
        [from, to]
      ),
      db.execute(
        `SELECT status, payment_method, COUNT(*) AS count, COALESCE(SUM(total), 0) AS total
         FROM orders
         WHERE DATE(created_at) BETWEEN ? AND ?
         GROUP BY status, payment_method`,
        [from, to]
      ),
      db.execute(
        `SELECT p.id, p.name, p.sku, p.price, p.cost_price,
          COALESCE(SUM(oi.quantity), 0) AS qty_sold,
          COALESCE(SUM(oi.price * oi.quantity), 0) AS revenue,
          COALESCE(SUM((oi.price - COALESCE(p.cost_price, 0)) * oi.quantity), 0) AS profit
         FROM products p
         JOIN order_items oi ON oi.product_id = p.id
         JOIN orders o ON o.id = oi.order_id
         WHERE o.status <> 'cancelled' AND DATE(o.created_at) BETWEEN ? AND ?
         GROUP BY p.id
         ORDER BY qty_sold DESC
         LIMIT 15`,
        [from, to]
      ),
      db.query(
        `SELECT COUNT(*) AS sku_count,
          COALESCE(SUM(stock), 0) AS total_units,
          COALESCE(SUM(stock * cost_price), 0) AS total_cost_value,
          COALESCE(SUM(stock * price), 0) AS total_retail_value,
          SUM(stock = 0) AS out_of_stock_count,
          SUM(stock > 0 AND stock <= low_stock_threshold) AS low_stock_count
         FROM products WHERE is_active = TRUE`
      ),
      db.execute(
        `SELECT u.id, u.name, u.email, u.phone,
          COUNT(o.id) AS order_count,
          COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total ELSE 0 END), 0) AS total_spent,
          MAX(o.created_at) AS last_order_at
         FROM users u
         LEFT JOIN orders o ON o.user_id = u.id AND DATE(o.created_at) BETWEEN ? AND ?
         WHERE u.role = 'customer'
         GROUP BY u.id
         ORDER BY total_spent DESC
         LIMIT 20`,
        [from, to]
      ),
      db.execute(
        `SELECT c.id, c.code, c.name, c.discount_type, c.discount_value, c.used_count, c.usage_limit,
          COUNT(o.id) AS orders_count,
          COALESCE(SUM(o.discount_amount), 0) AS total_discount,
          COALESCE(SUM(o.total), 0) AS total_revenue
         FROM coupons c
         LEFT JOIN orders o ON o.coupon_id = c.id AND o.status <> 'cancelled' AND DATE(o.created_at) BETWEEN ? AND ?
         GROUP BY c.id
         ORDER BY orders_count DESC, c.created_at DESC`,
        [from, to]
      )
    ]);

    const profit = profitRows[0] || { item_revenue: 0, total_cost: 0, gross_profit: 0 };
    const itemRev = Number(profit.item_revenue || 0);
    const grossProfit = Number(profit.gross_profit || 0);

    res.json({
      range: { from, to },
      revenueByDate: revenueRows,
      profitSummary: {
        itemRevenue: itemRev,
        totalCost: Number(profit.total_cost || 0),
        grossProfit,
        profitMargin: itemRev > 0 ? Number(((grossProfit / itemRev) * 100).toFixed(2)) : 0
      },
      orderStats,
      bestsellers,
      inventorySummary: inventoryReport[0],
      topCustomers: customerReport,
      promotionEffectiveness: promotionReport
    });
  } catch (error) { next(error); }
}

module.exports = {
  listOrders,
  orderDetail,
  updateOrderStatus,
  assignOrderStaff,
  updateOrderPayment,
  handleOrderReturn,
  listInventory,
  createInventoryTransaction,
  listInventoryTransactions,
  updateLowStockThreshold,
  listReviews,
  moderateReview,
  replyReview,
  getContent,
  updateContent,
  createBanner,
  updateBanner,
  deleteBanner,
  getPublicContent,
  reports
};
