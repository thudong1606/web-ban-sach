const db = require('../config/ket_noi_co_so_du_lieu');
const Category = require('../models/DanhMuc');
const Coupon = require('../models/MaGiamGia');
const isText = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;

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

async function dashboard(req,res,next){
  try{
    const period=['day','month','year'].includes(req.query.period)?req.query.period:'day';
    const [[users],[orders],[statuses],[products],[inventory],[pending]]=await Promise.all([
      db.query("SELECT COUNT(*) total,SUM(role='customer') customers,SUM(role='customer' AND is_active=TRUE) active_customers,SUM(role='customer' AND created_at>=DATE_SUB(NOW(),INTERVAL 30 DAY)) new_customers_30d,SUM(role='staff') staff,SUM(role='staff' AND work_status='working' AND is_active=TRUE) active_staff FROM users"),
      db.query("SELECT COUNT(*) total_orders,COALESCE(SUM(CASE WHEN status<>'cancelled' THEN total ELSE 0 END),0) total_revenue,COALESCE(SUM(CASE WHEN status<>'cancelled' AND DATE(created_at)=CURDATE() THEN total ELSE 0 END),0) today_revenue,COALESCE(SUM(CASE WHEN status<>'cancelled' AND YEAR(created_at)=YEAR(CURDATE()) AND MONTH(created_at)=MONTH(CURDATE()) THEN total ELSE 0 END),0) month_revenue FROM orders"),
      db.query('SELECT status,COUNT(*) count,COALESCE(SUM(total),0) amount FROM orders GROUP BY status'),
      db.query("SELECT p.id,p.name,p.sku,p.price,p.stock,COALESCE(SUM(CASE WHEN o.status<>'cancelled' THEN oi.quantity ELSE 0 END),0) ordered_qty,COALESCE(SUM(CASE WHEN o.status<>'cancelled' THEN oi.price*oi.quantity ELSE 0 END),0) ordered_revenue FROM products p LEFT JOIN order_items oi ON oi.product_id=p.id LEFT JOIN orders o ON o.id=oi.order_id GROUP BY p.id ORDER BY ordered_qty DESC,p.created_at DESC LIMIT 8"),
      db.query('SELECT COUNT(*) total_products,SUM(is_active=TRUE) active_products,COALESCE(SUM(stock),0) total_stock,SUM(stock=0 AND is_active=TRUE) out_of_stock FROM products'),
      db.query("SELECT id,shipping_name,shipping_phone,total,status,created_at FROM orders WHERE status IN ('pending','confirmed') ORDER BY created_at ASC LIMIT 10")
    ]);
    let revenueSeries=[];let grouping=period==='day'?'%Y-%m-%d':period==='month'?'%Y-%m':'%Y';let interval=period==='day'?13:period==='month'?11:100;
    const [series]=await db.query("SELECT DATE_FORMAT(created_at,'"+grouping+"') label,COUNT(*) orders,COALESCE(SUM(total),0) revenue FROM orders WHERE status<>'cancelled' AND created_at>=DATE_SUB(CURDATE(),INTERVAL "+interval+(period==='day'?' DAY':period==='month'?' MONTH':' YEAR')+") GROUP BY label ORDER BY label");revenueSeries=series;
    const o=orders[0]||{},u=users[0]||{},i=inventory[0]||{};
    res.json({overview:{totalRevenue:Number(o.total_revenue||0),todayRevenue:Number(o.today_revenue||0),monthRevenue:Number(o.month_revenue||0),totalOrders:Number(o.total_orders||0),customers:Number(u.customers||0),activeCustomers:Number(u.active_customers||0),newCustomers30d:Number(u.new_customers_30d||0),staff:Number(u.staff||0),activeStaff:Number(u.active_staff||0),totalProducts:Number(i.total_products||0),activeProducts:Number(i.active_products||0),totalStock:Number(i.total_stock||0),outOfStock:Number(i.out_of_stock||0)},ordersByStatus:statuses.map(x=>({...x,count:Number(x.count),amount:Number(x.amount)})),revenueSeries:revenueSeries.map(x=>({...x,orders:Number(x.orders),revenue:Number(x.revenue)})),topProducts:products,alerts:{pendingOrders:pending}});
  }catch(error){next(error)}
}

async function categories(req, res, next) {
  try {
    const [rows] = await Category.findAll();
    res.json(rows);
  } catch (error) { next(error); }
}

async function createCategory(req, res, next) {
  try {
    const { name, slug, description, parent_id, sort_order = 0, is_active = true } = req.body;
    const sortOrder = Number(sort_order), parentId = parent_id == null || parent_id === '' ? null : Number(parent_id);
    if (!isText(name, 100) || !isText(slug, 120) || (description != null && typeof description !== 'string') || !Number.isSafeInteger(sortOrder) || sortOrder < 0 || (parentId != null && (!Number.isSafeInteger(parentId) || parentId < 1)) || typeof is_active !== 'boolean') return res.status(400).json({ success: false, code: 'INVALID_CATEGORY_BODY', message: 'Du lieu danh muc khong hop le.' });
    const [result] = await Category.create({ ...req.body, name: name.trim(), slug: slug.trim(), parent_id: parentId, sort_order: sortOrder });
    return res.status(201).json({ success: true, id: result.insertId, message: 'Da tao danh muc.' });
  } catch (error) { next(error); }
}

async function updateCategory(req, res, next) {
  try {
    const id = Number(req.params.id), { name, slug, description, parent_id, sort_order = 0, is_active = true } = req.body;
    const sortOrder = Number(sort_order), parentId = parent_id == null || parent_id === '' ? null : Number(parent_id);
    if (!Number.isSafeInteger(id) || id < 1 || !isText(name, 100) || !isText(slug, 120) || (description != null && typeof description !== 'string') || !Number.isSafeInteger(sortOrder) || sortOrder < 0 || (parentId != null && (!Number.isSafeInteger(parentId) || parentId < 1)) || typeof is_active !== 'boolean') return res.status(400).json({ success: false, code: 'INVALID_CATEGORY_BODY', message: 'Du lieu danh muc khong hop le.' });
    await Category.update(id, { ...req.body, name: name.trim(), slug: slug.trim(), parent_id: parentId, sort_order: sortOrder });
    return res.json({ success: true, message: 'Da cap nhat danh muc.' });
  } catch (error) { next(error); }
}

async function deleteCategory(req, res, next) {
  try {
    await Category.delete(req.params.id);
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
    res.json({ message: `Đã gắn ${productIds.length} sản phẩm vào danh mục.` });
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
    const { code, discount_type, discount_value, minimum_order = 0, max_discount, applicable_category_id, usage_limit, is_active = true } = req.body;
    const value = Number(discount_value), minimum = Number(minimum_order);
    const limit = usage_limit == null || usage_limit === '' ? null : Number(usage_limit);
    const max = max_discount == null || max_discount === '' ? null : Number(max_discount);
    const categoryId = applicable_category_id == null || applicable_category_id === '' ? null : Number(applicable_category_id);
    if (!isText(code, 50) || !['percent', 'fixed'].includes(discount_type) || !Number.isFinite(value) || value <= 0 || (discount_type === 'percent' && value > 100) || !Number.isFinite(minimum) || minimum < 0 || (max != null && (!Number.isFinite(max) || max < 0)) || (limit != null && (!Number.isSafeInteger(limit) || limit < 1)) || (categoryId != null && (!Number.isSafeInteger(categoryId) || categoryId < 1)) || typeof is_active !== 'boolean') return res.status(400).json({ success: false, code: 'INVALID_COUPON_BODY', message: 'Du lieu ma giam gia khong hop le.' });
    const coupon = { ...req.body, code: code.trim(), discount_value: value, minimum_order: minimum, max_discount: max, usage_limit: limit, applicable_category_id: categoryId };
    const [result] = await Coupon.create(coupon);
    return res.status(201).json({ success: true, id: result.insertId, message: 'Da tao ma giam gia.' });
  } catch (error) { next(error); }
}

async function updateCoupon(req, res, next) {
  try {
    const id = Number(req.params.id), { code, discount_type, discount_value, minimum_order = 0, max_discount, applicable_category_id, usage_limit, is_active = true } = req.body;
    const value = Number(discount_value), minimum = Number(minimum_order);
    const limit = usage_limit == null || usage_limit === '' ? null : Number(usage_limit);
    const max = max_discount == null || max_discount === '' ? null : Number(max_discount);
    const categoryId = applicable_category_id == null || applicable_category_id === '' ? null : Number(applicable_category_id);
    if (!Number.isSafeInteger(id) || id < 1 || !isText(code, 50) || !['percent', 'fixed'].includes(discount_type) || !Number.isFinite(value) || value <= 0 || (discount_type === 'percent' && value > 100) || !Number.isFinite(minimum) || minimum < 0 || (max != null && (!Number.isFinite(max) || max < 0)) || (limit != null && (!Number.isSafeInteger(limit) || limit < 1)) || (categoryId != null && (!Number.isSafeInteger(categoryId) || categoryId < 1)) || typeof is_active !== 'boolean') return res.status(400).json({ success: false, code: 'INVALID_COUPON_BODY', message: 'Du lieu ma giam gia khong hop le.' });
    const coupon = { ...req.body, code: code.trim(), discount_value: value, minimum_order: minimum, max_discount: max, usage_limit: limit, applicable_category_id: categoryId };
    await Coupon.update(id, coupon);
    return res.json({ success: true, message: 'Da cap nhat ma giam gia.' });
  } catch (error) { next(error); }
}

async function deleteCoupon(req, res, next) {
  try {
    await Coupon.delete(req.params.id);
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
  coupons,
  createCoupon,
  updateCoupon,
  deleteCoupon
};
