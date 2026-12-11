const db = require('../config/ket_noi_co_so_du_lieu');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const { logActivity } = require('../utils/activityLogger');

async function stats(req, res, next) {
  try {
    const [userRows] = await db.query(`SELECT COUNT(*) count,SUM(role='customer') customers,SUM(role='staff') staff FROM users`);
    const [productRows] = await db.query('SELECT COUNT(*) count FROM products WHERE is_active=TRUE');
    const [orderRows] = await db.query('SELECT COUNT(*) count,SUM(total) revenue FROM orders WHERE status<>"cancelled"');
    res.json({
      users: userRows[0].count,
      customers: Number(userRows[0].customers || 0),
      staff: Number(userRows[0].staff || 0),
      products: productRows[0].count,
      orders: orderRows[0].count,
      revenue: Number(orderRows[0].revenue || 0)
    });
  } catch (error) { next(error); }
}

async function dashboard(req, res, next) {
  try {
    const period = ['day', 'month', 'year'].includes(req.query.period) ? req.query.period : 'day';
    const [
      [userRows],
      [orderSummary],
      [orderStatusRows],
      [topProducts],
      [inventorySummary],
      [lowStockProducts],
      [pendingOrders],
      [recentActivities]
    ] = await Promise.all([
      db.query(`SELECT COUNT(*) total,
        SUM(role='customer') customers,
        SUM(role='customer' AND is_active=TRUE) active_customers,
        SUM(role='customer' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) new_customers_30d,
        SUM(role='staff') staff,
        SUM(role='staff' AND work_status='working' AND is_active=TRUE) active_staff
        FROM users`),
      db.query(`SELECT COUNT(*) total_orders,
        COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total ELSE 0 END), 0) total_revenue,
        COALESCE(SUM(CASE WHEN status <> 'cancelled' AND DATE(created_at) = CURDATE() THEN total ELSE 0 END), 0) today_revenue,
        COALESCE(SUM(CASE WHEN status <> 'cancelled' AND YEAR(created_at)=YEAR(CURDATE()) AND MONTH(created_at)=MONTH(CURDATE()) THEN total ELSE 0 END), 0) month_revenue
        FROM orders`),
      db.query(`SELECT status, COUNT(*) count, COALESCE(SUM(total),0) amount FROM orders GROUP BY status`),
      db.query(`SELECT p.id, p.name, p.sku, p.price, p.stock, p.sold_count,
        COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN oi.quantity ELSE 0 END), 0) ordered_qty,
        COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN oi.price * oi.quantity ELSE 0 END), 0) ordered_revenue
        FROM products p
        LEFT JOIN order_items oi ON oi.product_id = p.id
        LEFT JOIN orders o ON o.id = oi.order_id
        GROUP BY p.id
        ORDER BY p.sold_count DESC, ordered_qty DESC
        LIMIT 8`),
      db.query(`SELECT COUNT(*) total_products,
        SUM(is_active=TRUE) active_products,
        COALESCE(SUM(stock), 0) total_stock,
        SUM(stock = 0 AND is_active=TRUE) out_of_stock,
        SUM(stock > 0 AND stock <= low_stock_threshold AND is_active=TRUE) low_stock
        FROM products`),
      db.query(`SELECT id, name, sku, stock, low_stock_threshold
        FROM products
        WHERE is_active=TRUE AND stock <= low_stock_threshold
        ORDER BY stock ASC, id ASC
        LIMIT 10`),
      db.query(`SELECT id, shipping_name, shipping_phone, total, status, created_at
        FROM orders
        WHERE status IN ('pending', 'confirmed') OR return_status = 'requested'
        ORDER BY created_at ASC
        LIMIT 10`),
      db.query(`SELECT al.*, u.name AS user_name, u.email AS user_email, u.role AS user_role
        FROM activity_logs al
        LEFT JOIN users u ON u.id = al.user_id
        ORDER BY al.created_at DESC, al.id DESC
        LIMIT 15`)
    ]);

    let revenueSeries = [];
    if (period === 'day') {
      const [rows] = await db.query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS label,
        COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
        FROM orders
        WHERE status <> 'cancelled' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
        GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
        ORDER BY label ASC`);
      revenueSeries = rows;
    } else if (period === 'month') {
      const [rows] = await db.query(`SELECT DATE_FORMAT(created_at, '%Y-%m') AS label,
        COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
        FROM orders
        WHERE status <> 'cancelled' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 11 MONTH)
        GROUP BY DATE_FORMAT(created_at, '%Y-%m')
        ORDER BY label ASC`);
      revenueSeries = rows;
    } else {
      const [rows] = await db.query(`SELECT CAST(YEAR(created_at) AS CHAR) AS label,
        COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
        FROM orders
        WHERE status <> 'cancelled'
        GROUP BY YEAR(created_at)
        ORDER BY label ASC`);
      revenueSeries = rows;
    }

    res.json({
      overview: {
        totalRevenue: Number(orderSummary[0].total_revenue || 0),
        todayRevenue: Number(orderSummary[0].today_revenue || 0),
        monthRevenue: Number(orderSummary[0].month_revenue || 0),
        totalOrders: Number(orderSummary[0].total_orders || 0),
        customers: Number(userRows[0].customers || 0),
        activeCustomers: Number(userRows[0].active_customers || 0),
        newCustomers30d: Number(userRows[0].new_customers_30d || 0),
        staff: Number(userRows[0].staff || 0),
        activeStaff: Number(userRows[0].active_staff || 0),
        totalProducts: Number(inventorySummary[0].total_products || 0),
        activeProducts: Number(inventorySummary[0].active_products || 0),
        totalStock: Number(inventorySummary[0].total_stock || 0),
        outOfStock: Number(inventorySummary[0].out_of_stock || 0),
        lowStock: Number(inventorySummary[0].low_stock || 0)
      },
      ordersByStatus: orderStatusRows.map((r) => ({ status: r.status, count: Number(r.count), amount: Number(r.amount) })),
      revenueSeries: revenueSeries.map((r) => ({ label: r.label, orders: Number(r.orders), revenue: Number(r.revenue) })),
      topProducts,
      alerts: {
        lowStockProducts,
        pendingOrders
      },
      recentActivities
    });
  } catch (error) { next(error); }
}

async function categories(req, res, next) {
  try {
    const [rows] = await Category.findAll();
    res.json(rows);
  } catch (error) { next(error); }
}

async function createCategory(req, res, next) {
  try {
    if (!req.body.name || !req.body.slug) return res.status(400).json({ message: 'Thiếu tên hoặc slug.' });
    const [result] = await Category.create(req.body);
    await logActivity(req.user.id, 'CREATE_CATEGORY', 'category', result.insertId, req.body.name);
    res.status(201).json({ id: result.insertId, message: 'Đã tạo danh mục.' });
  } catch (error) { next(error); }
}

async function updateCategory(req, res, next) {
  try {
    await Category.update(req.params.id, req.body);
    await logActivity(req.user.id, 'UPDATE_CATEGORY', 'category', Number(req.params.id), req.body.name || '');
    res.json({ message: 'Cập nhật danh mục thành công.' });
  } catch (error) { next(error); }
}

async function deleteCategory(req, res, next) {
  try {
    await Category.delete(req.params.id);
    await logActivity(req.user.id, 'DELETE_CATEGORY', 'category', Number(req.params.id));
    res.json({ message: 'Đã xóa danh mục.' });
  } catch (error) { next(error); }
}

async function assignCategoryProducts(req, res, next) {
  try {
    const categoryId = Number(req.params.id);
    const productIds = Array.isArray(req.body.productIds) ? req.body.productIds.map(Number).filter(Boolean) : [];
    const [cats] = await Category.findById(categoryId);
    if (!cats.length) return res.status(404).json({ message: 'Không tìm thấy danh mục.' });
    if (productIds.length) {
      const placeholders = productIds.map(() => '?').join(',');
      await db.execute(`UPDATE products SET category_id=? WHERE id IN (${placeholders})`, [categoryId, ...productIds]);
    }
    await logActivity(req.user.id, 'ASSIGN_CATEGORY_PRODUCTS', 'category', categoryId, `Gắn ${productIds.length} sản phẩm`);
    res.json({ message: `Đã gắn ${productIds.length} sản phẩm vào danh mục.` });
  } catch (error) { next(error); }
}

async function brands(req, res, next) {
  try {
    const [rows] = await db.query(
      `SELECT b.*,
        (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id OR p.brand = b.name) AS product_count
       FROM brands b
       ORDER BY b.sort_order ASC, b.name ASC`
    );
    res.json(rows);
  } catch (error) { next(error); }
}

async function createBrand(req, res, next) {
  try {
    const { name, slug, description, logo_url, sort_order = 0, is_active = true } = req.body;
    if (!name || !slug) return res.status(400).json({ message: 'Thiếu tên hoặc slug thương hiệu.' });
    const [result] = await db.execute(
      'INSERT INTO brands (name, slug, description, logo_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), slug.trim(), description || null, logo_url || null, Number(sort_order) || 0, is_active !== false]
    );
    await logActivity(req.user.id, 'CREATE_BRAND', 'brand', result.insertId, name);
    res.status(201).json({ id: result.insertId, message: 'Đã tạo thương hiệu.' });
  } catch (error) { next(error); }
}

async function updateBrand(req, res, next) {
  try {
    const { name, slug, description, logo_url, sort_order = 0, is_active = true } = req.body;
    await db.execute(
      'UPDATE brands SET name=?, slug=?, description=?, logo_url=?, sort_order=?, is_active=? WHERE id=?',
      [name.trim(), slug.trim(), description || null, logo_url || null, Number(sort_order) || 0, is_active !== false, req.params.id]
    );
    await logActivity(req.user.id, 'UPDATE_BRAND', 'brand', Number(req.params.id), name);
    res.json({ message: 'Cập nhật thương hiệu thành công.' });
  } catch (error) { next(error); }
}

async function deleteBrand(req, res, next) {
  try {
    await db.execute('DELETE FROM brands WHERE id=?', [req.params.id]);
    await logActivity(req.user.id, 'DELETE_BRAND', 'brand', Number(req.params.id));
    res.json({ message: 'Đã xóa thương hiệu.' });
  } catch (error) { next(error); }
}

async function coupons(req, res, next) {
  try {
    const [rows] = await Coupon.findAll();
    res.json(rows);
  } catch (error) { next(error); }
}

async function createCoupon(req, res, next) {
  try {
    if (!req.body.code || !req.body.discount_type || req.body.discount_value == null) {
      return res.status(400).json({ message: 'Thiếu dữ liệu mã giảm giá.' });
    }
    const [result] = await Coupon.create(req.body);
    await logActivity(req.user.id, 'CREATE_COUPON', 'coupon', result.insertId, req.body.code);
    res.status(201).json({ id: result.insertId, message: 'Đã tạo mã giảm giá.' });
  } catch (error) { next(error); }
}

async function updateCoupon(req, res, next) {
  try {
    await Coupon.update(req.params.id, req.body);
    await logActivity(req.user.id, 'UPDATE_COUPON', 'coupon', Number(req.params.id), req.body.code || '');
    res.json({ message: 'Cập nhật mã giảm giá thành công.' });
  } catch (error) { next(error); }
}

async function deleteCoupon(req, res, next) {
  try {
    await Coupon.delete(req.params.id);
    await logActivity(req.user.id, 'DELETE_COUPON', 'coupon', Number(req.params.id));
    res.json({ message: 'Đã xóa mã giảm giá.' });
  } catch (error) { next(error); }
}

module.exports = {
  stats,
  dashboard,
  categories,
  createCategory,
  updateCategory,
  deleteCategory,
  assignCategoryProducts,
  brands,
  createBrand,
  updateBrand,
  deleteBrand,
  coupons,
  createCoupon,
  updateCoupon,
  deleteCoupon
};
