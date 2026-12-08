const db = require('../config/database');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');

async function stats(req, res, next) {
  try {
    const [userRows] = await db.query('SELECT COUNT(*) count FROM users');
    const [productRows] = await db.query('SELECT COUNT(*) count FROM products WHERE is_active=TRUE');
    const [orderRows] = await db.query('SELECT COUNT(*) count,SUM(total) revenue FROM orders WHERE status<>"cancelled"');
    res.json({
       users: userRows[0].count, 
       products: productRows[0].count, 
       orders: orderRows[0].count, 
       revenue: Number(orderRows[0].revenue || 0) });
  } catch (error) { next(error); }
}

async function users(req, res, next) {
  try { const [rows] = await db.query('SELECT id,name,email,phone,address,role,is_active,created_at FROM users ORDER BY created_at DESC'); res.json(rows); } catch (error) { next(error); }
}
async function updateUser(req, res, next) {
  try { await db.execute('UPDATE users SET name=?,phone=?,address=?,role=?,is_active=? WHERE id=?', [req.body.name, req.body.phone || null, req.body.address || null, req.body.role || 'customer', req.body.is_active !== false, req.params.id]); res.json({ message: 'Cập nhật tài khoản thành công.' }); } catch (error) { next(error); }
}
async function deleteUser(req, res, next) {
  try { await db.execute('UPDATE users SET is_active=FALSE WHERE id=?', [req.params.id]);
     res.json({ message: 'Đã vô hiệu hóa tài khoản.' });
     } catch (error) { next(error); }
}

async function categories(req, res, next) { try { const [rows] = await Category.findAll();
   res.json(rows);
   } catch (error) { next(error); } }
async function createCategory(req, res, next) { try { if (!req.body.name || !req.body.slug)
   return res.status(400).json({ message: 'Thiếu tên hoặc slug.' });
    const [result] = await Category.create(req.body);
   res.status(201).json({ 
    id: result.insertId
   }); 
  } catch (error) { next(error); } }
async function updateCategory(req, res, next) { 
  try { await Category.update(req.params.id, req.body); 
  res.json({ message: 'Cập nhật danh mục thành công.' }); 
} catch (error)
 { next(error); }
 }
async function deleteCategory(req, res, next) { try { await Category.delete(req.params.id); res.json({ message: 'Đã xóa danh mục.' }); } catch (error) { next(error); } }

async function coupons(req, res, next) { try { const [rows] = await Coupon.findAll(); res.json(rows); } catch (error) { next(error); } }
async function createCoupon(req, res, next) { try { if (!req.body.code || !req.body.discount_type || req.body.discount_value == null) return res.status(400).json({ message: 'Thiếu dữ liệu mã giảm giá.' }); await Coupon.create(req.body); res.status(201).json({ message: 'Đã tạo mã giảm giá.' }); } catch (error) { next(error); } }
async function updateCoupon(req, res, next) { try { await Coupon.update(req.params.id, req.body); res.json({ message: 'Cập nhật mã giảm giá thành công.' }); } catch (error) { next(error); } }
async function deleteCoupon(req, res, next) { try { await Coupon.delete(req.params.id); res.json({ message: 'Đã xóa mã giảm giá.' }); } catch (error) { next(error); } }

module.exports = { stats, users, updateUser, deleteUser, categories, createCategory, updateCategory, deleteCategory, coupons, createCoupon, updateCoupon, deleteCoupon };
