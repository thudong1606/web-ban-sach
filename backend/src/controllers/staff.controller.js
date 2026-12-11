const db = require('../config/ket_noi_co_so_du_lieu');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { hasAnyPermission } = require('../middleware/permission');
const { logActivity } = require('../utils/activityLogger');

// ==========================================
// A. DASHBOARD NHÂN VIÊN
// ==========================================

async function dashboard(req, res, next) {
  try {
    const staffId = req.user.id;
    const perms = req.userPermissions;
    const canSeeInventoryAlerts = hasAnyPermission(perms, ['inventory.alerts', 'inventory.manage', 'inventory.view']);

    const [
      [summaryRows],
      [myHistory],
      [lowStock]
    ] = await Promise.all([
      db.execute(
        `SELECT
          COUNT(*) AS assigned_total,
          SUM(status = 'pending') AS pending_count,
          SUM(status = 'confirmed' OR prep_status IN ('preparing', 'packed')) AS processing_count,
          SUM(status = 'shipping' OR prep_status = 'ready_to_ship') AS shipping_count,
          SUM(status = 'completed') AS completed_count
         FROM orders
         WHERE assigned_staff_id = ?`,
        [staffId]
      ),
      db.execute(
        `SELECT id, action, entity_type, entity_id, detail, created_at
         FROM activity_logs
         WHERE user_id = ?
         ORDER BY created_at DESC, id DESC
         LIMIT 15`,
        [staffId]
      ),
      canSeeInventoryAlerts
        ? db.query(
            `SELECT id, name, sku, stock, low_stock_threshold
             FROM products
             WHERE is_active = TRUE AND stock <= low_stock_threshold
             ORDER BY stock ASC
             LIMIT 10`
          )
        : Promise.resolve([[]])
    ]);

    res.json({
      permissions: [...perms],
      summary: {
        assignedTotal: Number(summaryRows[0].assigned_total || 0),
        pendingCount: Number(summaryRows[0].pending_count || 0),
        processingCount: Number(summaryRows[0].processing_count || 0),
        shippingCount: Number(summaryRows[0].shipping_count || 0),
        completedCount: Number(summaryRows[0].completed_count || 0)
      },
      inventoryAlerts: canSeeInventoryAlerts ? lowStock : null,
      recentWork: myHistory
    });
  } catch (err) { next(err); }
}

// ==========================================
// B. XỬ LÝ ĐƠN HÀNG
// ==========================================

async function listOrders(req, res, next) {
  try {
    const perms = req.userPermissions;
    const canViewAll = hasAnyPermission(perms, ['orders.manage']);
    const q = String(req.query.q || '').trim();
    const status = String(req.query.status || '').trim();

    const where = [];
    const params = [];
    if (!canViewAll) {
      where.push('o.assigned_staff_id = ?');
      params.push(req.user.id);
    }
    if (q) {
      where.push('(CAST(o.id AS CHAR) LIKE ? OR o.shipping_name LIKE ? OR o.shipping_phone LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (status) {
      where.push('o.status = ?');
      params.push(status);
    }

    const [rows] = await db.execute(
      `SELECT o.id, o.user_id, o.assigned_staff_id, o.shipping_name, o.shipping_phone, o.shipping_address,
        o.note, o.staff_note, o.total, o.payment_method, o.status, o.prep_status,
        o.return_status, o.return_reason, o.refund_status, o.refund_amount, o.created_at,
        p.status AS payment_status
       FROM orders o
       LEFT JOIN payments p ON p.order_id = o.id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY o.created_at DESC`,
      params
    );
    res.json(rows);
  } catch (err) { next(err); }
}

async function orderDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const canViewAll = hasAnyPermission(req.userPermissions, ['orders.manage']);
    const [rows] = await db.execute(
      `SELECT o.*, p.status AS payment_status
       FROM orders o
       LEFT JOIN payments p ON p.order_id = o.id
       WHERE o.id = ? ${canViewAll ? '' : 'AND o.assigned_staff_id = ?'}`,
      canViewAll ? [id] : [id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy đơn hàng hoặc bạn không phụ trách đơn này.' });
    const [[items], [history]] = await Promise.all([Order.findItems(id), Order.findHistory(id)]);
    res.json({ ...rows[0], items, history });
  } catch (err) { next(err); }
}

async function processOrder(req, res, next) {
  const connection = await db.getConnection();
  try {
    const id = Number(req.params.id);
    const perms = req.userPermissions;
    const canViewAll = hasAnyPermission(perms, ['orders.manage']);
    const canShipping = hasAnyPermission(perms, ['orders.shipping', 'orders.manage']);
    const canApproveRefund = hasAnyPermission(perms, ['orders.refund_approve']);

    const { status, prep_status, staff_note, cancel_request_note, return_reason, request_return, approve_refund } = req.body;

    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT * FROM orders WHERE id=? ${canViewAll ? '' : 'AND assigned_staff_id=?'} FOR UPDATE`,
      canViewAll ? [id] : [id, req.user.id]
    );
    if (!rows.length) throw Object.assign(new Error('Không tìm thấy đơn hàng hoặc bạn không phụ trách đơn này.'), { status: 404 });
    const order = rows[0];

    // Check shipping permission
    if (status && ['shipping', 'completed'].includes(status) && !canShipping) {
      throw Object.assign(new Error('Bạn chưa được cấp quyền cập nhật trạng thái giao hàng.'), { status: 403 });
    }

    // Staff cannot approve refund without special permission
    if (approve_refund && !canApproveRefund) {
      throw Object.assign(new Error('Nhân viên không được tự ý phê duyệt hoàn tiền. Vui lòng chuyển yêu cầu cho Admin.'), { status: 403 });
    }

    if (status && status !== order.status) {
      const allowed = {
        pending: ['confirmed', 'cancelled'],
        confirmed: ['shipping', 'cancelled'],
        shipping: ['completed'],
        completed: [],
        cancelled: []
      };
      if (!allowed[order.status]?.includes(status)) {
        throw Object.assign(new Error(`Không thể chuyển trạng thái từ "${order.status}" sang "${status}".`), { status: 409 });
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
        [id, order.status, status, req.user.id, cancel_request_note || staff_note || 'Nhân viên xử lý đơn']
      );
    }

    if (prep_status && ['none', 'preparing', 'packed', 'ready_to_ship'].includes(prep_status)) {
      await connection.execute('UPDATE orders SET prep_status=? WHERE id=?', [prep_status, id]);
    }
    if (staff_note !== undefined) {
      await connection.execute('UPDATE orders SET staff_note=? WHERE id=?', [staff_note || null, id]);
    }
    if (request_return) {
      // Staff receives return request and forwards refund request to ADMIN
      await connection.execute(
        "UPDATE orders SET return_status='requested', return_reason=?, refund_status='pending', refund_amount=? WHERE id=?",
        [return_reason || 'Nhân viên tiếp nhận yêu cầu hoàn trả', order.total, id]
      );
    }
    if (approve_refund && canApproveRefund) {
      await connection.execute("UPDATE orders SET refund_status='approved' WHERE id=?", [id]);
      await connection.execute("UPDATE payments SET status='refunded' WHERE order_id=?", [id]);
    }

    await connection.commit();
    await logActivity(req.user.id, 'STAFF_PROCESS_ORDER', 'order', id, `status=${status || order.status}, prep=${prep_status || order.prep_status}`);
    res.json({ message: 'Đã cập nhật xử lý đơn hàng.' });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

// ==========================================
// C. QUẢN LÝ SẢN PHẨM (THEO QUYỀN, KHÔNG XÓA)
// ==========================================

async function listProducts(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const [rows] = await db.execute(
      `SELECT p.id, p.category_id, c.name AS category_name, p.name, p.slug, p.sku, p.brand,
        p.description, p.price, p.original_price, p.promo_price, p.stock, p.low_stock_threshold,
        p.is_featured, p.is_new, p.is_active,
        (SELECT image_url FROM product_images pi WHERE pi.product_id=p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${q ? 'WHERE p.name LIKE ? OR p.sku LIKE ?' : ''}
       ORDER BY p.updated_at DESC`,
      q ? [`%${q}%`, `%${q}%`] : []
    );
    res.json(rows);
  } catch (err) { next(err); }
}

async function productDetail(req, res, next) {
  try {
    const [rows] = await Product.findById(req.params.id);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    const [images] = await db.execute('SELECT * FROM product_images WHERE product_id=? ORDER BY is_primary DESC, sort_order ASC', [req.params.id]);
    res.json({ ...rows[0], images });
  } catch (err) { next(err); }
}

async function createProduct(req, res, next) {
  try {
    const { name, slug, sku, category_id, brand, description, price, original_price, promo_price, stock = 0 } = req.body;
    if (!name || !slug || !sku || price == null) {
      return res.status(400).json({ message: 'Thiếu tên, slug, SKU hoặc giá sản phẩm.' });
    }
    const [result] = await db.execute(
      `INSERT INTO products (category_id, name, slug, sku, brand, description, price, original_price, promo_price, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [category_id || null, name, slug, sku, brand || null, description || null, Number(price), original_price || null, promo_price || null, Number(stock) || 0]
    );
    await logActivity(req.user.id, 'STAFF_CREATE_PRODUCT', 'product', result.insertId, name);
    res.status(201).json({ id: result.insertId, message: 'Đã thêm sản phẩm mới.' });
  } catch (err) { next(err); }
}

async function updateProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    const perms = req.userPermissions;
    const canEditInfo = hasAnyPermission(perms, ['products.edit', 'products.manage']);
    const canEditPrice = hasAnyPermission(perms, ['products.price', 'products.manage']);
    const canEditImages = hasAnyPermission(perms, ['products.images', 'products.manage']);

    const [existing] = await db.execute('SELECT * FROM products WHERE id=?', [id]);
    if (!existing.length) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    const p = existing[0];

    const nextName = canEditInfo && req.body.name !== undefined ? req.body.name : p.name;
    const nextBrand = canEditInfo && req.body.brand !== undefined ? req.body.brand : p.brand;
    const nextCategory = canEditInfo && req.body.category_id !== undefined ? (req.body.category_id || null) : p.category_id;
    const nextDesc = canEditInfo && req.body.description !== undefined ? req.body.description : p.description;

    const nextPrice = canEditPrice && req.body.price !== undefined ? Number(req.body.price) : p.price;
    const nextOrig = canEditPrice && req.body.original_price !== undefined ? (req.body.original_price || null) : p.original_price;
    const nextPromo = canEditPrice && req.body.promo_price !== undefined ? (req.body.promo_price || null) : p.promo_price;

    await db.execute(
      'UPDATE products SET category_id=?, name=?, brand=?, description=?, price=?, original_price=?, promo_price=? WHERE id=?',
      [nextCategory, nextName, nextBrand, nextDesc, nextPrice, nextOrig, nextPromo, id]
    );

    if (canEditImages && Array.isArray(req.body.images)) {
      await db.execute('DELETE FROM product_images WHERE product_id=?', [id]);
      for (let i = 0; i < req.body.images.length; i++) {
        const img = req.body.images[i];
        const url = typeof img === 'string' ? img : img.image_url;
        if (url) {
          await db.execute('INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)', [id, url, i === 0, i + 1]);
        }
      }
    }

    await logActivity(req.user.id, 'STAFF_UPDATE_PRODUCT', 'product', id, nextName);
    res.json({ message: 'Đã cập nhật sản phẩm.' });
  } catch (err) { next(err); }
}

// ==========================================
// E. CHĂM SÓC KHÁCH HÀNG
// ==========================================

async function searchCustomersForSupport(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json([]);
    // Only return necessary non-sensitive info for order handling
    const [customers] = await db.execute(
      `SELECT id, name, phone, address
       FROM users
       WHERE role = 'customer' AND (name LIKE ? OR phone LIKE ?)
       LIMIT 20`,
      [`%${q}%`, `%${q}%`]
    );
    const [orders] = await db.execute(
      `SELECT id, shipping_name, shipping_phone, shipping_address, status, total, created_at
       FROM orders
       WHERE CAST(id AS CHAR) LIKE ? OR shipping_name LIKE ? OR shipping_phone LIKE ?
       ORDER BY created_at DESC
       LIMIT 20`,
      [`%${q}%`, `%${q}%`, `%${q}%`]
    );
    res.json({ customers, orders });
  } catch (err) { next(err); }
}

async function listSupportTickets(req, res, next) {
  try {
    const status = String(req.query.status || '').trim();
    const [rows] = await db.execute(
      `SELECT t.*, s.name AS assigned_staff_name
       FROM support_tickets t
       LEFT JOIN users s ON s.id = t.assigned_staff_id
       ${status ? 'WHERE t.status = ?' : ''}
       ORDER BY t.created_at DESC`,
      status ? [status] : []
    );
    res.json(rows);
  } catch (err) { next(err); }
}

async function createSupportTicket(req, res, next) {
  try {
    const { customer_name, customer_phone, order_id, category = 'inquiry', subject, message } = req.body;
    if (!customer_name || !subject || !message) {
      return res.status(400).json({ message: 'Thiếu tên khách hàng, tiêu đề hoặc nội dung.' });
    }
    const [result] = await db.execute(
      `INSERT INTO support_tickets (order_id, customer_name, customer_phone, category, subject, message, assigned_staff_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [order_id || null, customer_name, customer_phone || null, category, subject, message, req.user.id]
    );
    await logActivity(req.user.id, 'CREATE_SUPPORT_TICKET', 'support_ticket', result.insertId, subject);
    res.status(201).json({ id: result.insertId, message: 'Đã ghi nhận yêu cầu hỗ trợ.' });
  } catch (err) { next(err); }
}

async function replySupportTicket(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { staff_reply, status = 'resolved' } = req.body;
    await db.execute(
      'UPDATE support_tickets SET staff_reply=?, status=?, assigned_staff_id=COALESCE(assigned_staff_id, ?) WHERE id=?',
      [staff_reply || null, ['open', 'in_progress', 'resolved', 'closed'].includes(status) ? status : 'resolved', req.user.id, id]
    );
    await logActivity(req.user.id, 'REPLY_SUPPORT_TICKET', 'support_ticket', id, status);
    res.json({ message: 'Đã phản hồi yêu cầu hỗ trợ.' });
  } catch (err) { next(err); }
}

// ==========================================
// F. ĐÁNH GIÁ (CHỈ XEM, BÁO CÁO, PHẢN HỒI THEO QUYỀN)
// ==========================================

async function listReviews(req, res, next) {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.product_id, r.rating, r.comment, r.status, r.is_reported, r.report_reason,
        r.report_status, r.admin_reply, r.replied_at, r.created_at,
        u.name AS user_name, p.name AS product_name, p.sku
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN products p ON p.id = r.product_id
       ORDER BY r.created_at DESC`
    );
    res.json(rows);
  } catch (err) { next(err); }
}

async function reportReview(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { report_reason } = req.body;
    if (!report_reason?.trim()) return res.status(400).json({ message: 'Vui lòng nhập lý do báo cáo.' });
    await db.execute("UPDATE reviews SET is_reported=TRUE, report_reason=?, report_status='pending' WHERE id=?", [report_reason.trim(), id]);
    await logActivity(req.user.id, 'STAFF_REPORT_REVIEW', 'review', id, report_reason.trim());
    res.json({ message: 'Đã tiếp nhận báo cáo đánh giá để Admin xem xét.' });
  } catch (err) { next(err); }
}

async function replyReview(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { admin_reply } = req.body;
    await db.execute('UPDATE reviews SET admin_reply=?, replied_by=?, replied_at=NOW() WHERE id=?', [admin_reply || null, req.user.id, id]);
    await logActivity(req.user.id, 'STAFF_REPLY_REVIEW', 'review', id, admin_reply || '');
    res.json({ message: 'Đã lưu phản hồi đánh giá.' });
  } catch (err) { next(err); }
}

// ==========================================
// G. BÁO CÁO CÔNG VIỆC CÁ NHÂN
// ==========================================

async function performance(req, res, next) {
  try {
    const staffId = req.user.id;
    const [[counts], [actions], [orderHistory]] = await Promise.all([
      db.execute(
        `SELECT
          COUNT(*) AS total_assigned,
          SUM(status = 'completed') AS completed_orders,
          SUM(status IN ('pending','confirmed','shipping')) AS active_orders,
          SUM(status = 'completed' AND DATE(updated_at) = CURDATE()) AS completed_today
         FROM orders WHERE assigned_staff_id = ?`,
        [staffId]
      ),
      db.execute(
        'SELECT id, action, entity_type, entity_id, detail, created_at FROM activity_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 50',
        [staffId]
      ),
      db.execute(
        `SELECT h.id, h.order_id, h.from_status, h.to_status, h.note, h.created_at, o.shipping_name, o.total
         FROM order_status_history h
         JOIN orders o ON o.id = h.order_id
         WHERE h.changed_by = ?
         ORDER BY h.created_at DESC
         LIMIT 30`,
        [staffId]
      )
    ]);

    const c = counts[0];
    const total = Number(c.total_assigned || 0);
    const completed = Number(c.completed_orders || 0);

    res.json({
      metrics: {
        totalAssigned: total,
        completedOrders: completed,
        activeOrders: Number(c.active_orders || 0),
        completedToday: Number(c.completed_today || 0),
        completionRate: total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0
      },
      actions,
      orderHistory
    });
  } catch (err) { next(err); }
}

module.exports = {
  dashboard,
  listOrders,
  orderDetail,
  processOrder,
  listProducts,
  productDetail,
  createProduct,
  updateProduct,
  searchCustomersForSupport,
  listSupportTickets,
  createSupportTicket,
  replySupportTicket,
  listReviews,
  reportReview,
  replyReview,
  performance
};
