const db = require('../config/ket_noi_co_so_du_lieu');
const Order = require('../models/DonHang');
const Product = require('../models/SanPham');
const { hasAnyPermission } = require('../middleware/phan_quyen');
// ==========================================
// A. DASHBOARD NHÂN VIÊN
// ==========================================

async function dashboard(req, res, next) {
  try {
    const perms = req.userPermissions;
    const [rows] = await db.execute('SELECT COUNT(*) assigned_total, SUM(status="pending") pending_count, SUM(status="confirmed") processing_count, SUM(status="shipping") shipping_count, SUM(status="completed") completed_count FROM orders WHERE assigned_staff_id=?', [req.user.id]);
    const row = rows[0] || {};
    res.json({ permissions: [...perms], summary: {
      assignedTotal: Number(row.assigned_total || 0), pendingCount: Number(row.pending_count || 0),
      processingCount: Number(row.processing_count || 0), shippingCount: Number(row.shipping_count || 0),
      completedCount: Number(row.completed_count || 0)
    } });
  } catch (err) { next(err); }
}

// B. XỬ LÝ ĐƠN HÀNG
// ==========================================

async function listOrders(req, res, next) {
  try {
    const canViewAll = hasAnyPermission(req.userPermissions, ['orders.manage']);
    const q = String(req.query.q || '').trim();
    const status = String(req.query.status || '').trim();
    const where = [];
    const params = [];
    if (!canViewAll) { where.push('o.assigned_staff_id=?'); params.push(req.user.id); }
    if (q) { where.push('(CAST(o.id AS CHAR) LIKE ? OR o.shipping_name LIKE ? OR o.shipping_phone LIKE ?)'); params.push('%'+q+'%', '%'+q+'%', '%'+q+'%'); }
    if (status) { where.push('o.status=?'); params.push(status); }
    const [rows] = await db.execute('SELECT o.id,o.user_id,o.assigned_staff_id,o.shipping_name,o.shipping_phone,o.shipping_address,o.total,o.payment_method,o.status,o.created_at,p.status payment_status FROM orders o LEFT JOIN payments p ON p.order_id=o.id '+(where.length?'WHERE '+where.join(' AND '):'')+' ORDER BY o.created_at DESC', params);
    res.json(rows);
  } catch (err) { next(err); }
}

async function orderDetail(req, res, next) {
  try {
    const id=Number(req.params.id), canViewAll=hasAnyPermission(req.userPermissions,['orders.manage']);
    const [rows]=await db.execute('SELECT o.*,p.status payment_status FROM orders o LEFT JOIN payments p ON p.order_id=o.id WHERE o.id=?'+(canViewAll?'':' AND o.assigned_staff_id=?'),canViewAll?[id]:[id,req.user.id]);
    if(!rows.length)return res.status(404).json({message:'Kh?ng t?m th?y ??n h?ng ho?c b?n kh?ng ph? tr?ch ??n n?y.'});
    const [[items],[history]]=await Promise.all([Order.findItems(id),Order.findHistory(id)]);
    res.json({...rows[0],items,history});
  } catch(err){next(err)}
}

async function processOrder(req, res, next) {
  let connection;
  try {
    connection=await db.getConnection();
    const id=Number(req.params.id), canViewAll=hasAnyPermission(req.userPermissions,['orders.manage']);
    const canShipping=hasAnyPermission(req.userPermissions,['orders.shipping','orders.manage']);
    const {status,note}=req.body;
    await connection.beginTransaction();
    const [rows]=await connection.execute('SELECT * FROM orders WHERE id=?'+(canViewAll?'':' AND assigned_staff_id=?')+' FOR UPDATE',canViewAll?[id]:[id,req.user.id]);
    if(!rows.length)throw Object.assign(new Error('Kh?ng t?m th?y ??n h?ng ho?c b?n kh?ng ph? tr?ch ??n n?y.'),{status:404});
    const order=rows[0];
    if(status && ['shipping','completed'].includes(status) && !canShipping)throw Object.assign(new Error('B?n ch?a ???c c?p quy?n c?p nh?t tr?ng th?i giao h?ng.'),{status:403});
    const allowed={pending:['confirmed','cancelled'],confirmed:['shipping','cancelled'],shipping:['completed'],completed:[],cancelled:[]};
    if(status && status!==order.status){
      if(!allowed[order.status]?.includes(status))throw Object.assign(new Error('Kh?ng th? chuy?n tr?ng th?i ??n h?ng.'),{status:409});
      if(status==='cancelled'){
        const [items]=await connection.execute('SELECT product_id,quantity FROM order_items WHERE order_id=?',[id]);
        for(const item of items)if(item.product_id)await connection.execute('UPDATE products SET stock=stock+? WHERE id=?',[item.quantity,item.product_id]);
        await connection.execute("UPDATE payments SET status='failed' WHERE order_id=? AND status='pending'",[id]);
      } else if(status==='completed') await connection.execute("UPDATE payments SET status='paid' WHERE order_id=? AND status='pending'",[id]);
      await connection.execute('UPDATE orders SET status=? WHERE id=?',[status,id]);
      await connection.execute('INSERT INTO order_status_history(order_id,from_status,to_status,changed_by,note) VALUES(?,?,?,?,?)',[id,order.status,status,req.user.id,typeof note==='string'?note.slice(0,500):null]);
    }
    await connection.commit();res.json({message:'?? c?p nh?t tr?ng th?i ??n h?ng.'});
  } catch(err){if(connection)await connection.rollback().catch(()=>{});next(err)} finally {connection?.release()}
}

// C. QUẢN LÝ SẢN PHẨM (THEO QUYỀN, KHÔNG XÓA)
// ==========================================

async function listProducts(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const [rows] = await db.execute(
      `SELECT p.id, p.category_id, c.name AS category_name, p.name, p.slug, p.sku, p.brand,
        p.description, p.price, p.original_price, p.promo_price, p.stock, p.is_active,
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
    );    res.status(201).json({ id: result.insertId, message: 'Đã thêm sản phẩm mới.' });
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
    }    res.json({ message: 'Đã cập nhật sản phẩm.' });
  } catch (err) { next(err); }
}

// ==========================================
// E. CHĂM SÓC KHÁCH HÀNG
// ==========================================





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
    await db.execute("UPDATE reviews SET is_reported=TRUE, report_reason=?, report_status='pending' WHERE id=?", [report_reason.trim(), id]);    res.json({ message: 'Đã tiếp nhận báo cáo đánh giá để Admin xem xét.' });
  } catch (err) { next(err); }
}

async function replyReview(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { admin_reply } = req.body;
    await db.execute('UPDATE reviews SET admin_reply=?, replied_by=?, replied_at=NOW() WHERE id=?', [admin_reply || null, req.user.id, id]);    res.json({ message: 'Đã lưu phản hồi đánh giá.' });
  } catch (err) { next(err); }
}

// ==========================================
// G. BÁO CÁO CÔNG VIỆC CÁ NHÂN
// ==========================================


module.exports = {
  dashboard,
  listOrders,
  orderDetail,
  processOrder,
  listProducts,
  productDetail,
  createProduct,
  updateProduct,
  listReviews,
  reportReview,
  replyReview,
};
