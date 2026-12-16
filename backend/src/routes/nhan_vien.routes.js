const express = require('express');
const auth = require('../middleware/xac_thuc');
const { loadPermissions, requirePermission } = require('../middleware/phan_quyen');
const staffCtrl = require('../controllers/nhan_vien.controller');

const router = express.Router();

router.use(auth('staff', 'admin'), loadPermissions);

// A. Dashboard nhân viên
router.get('/dashboard', staffCtrl.dashboard);

// B. Xử lý đơn hàng
router.get('/orders', requirePermission('orders.view', 'orders.manage'), staffCtrl.listOrders);
router.get('/orders/:id', requirePermission('orders.view', 'orders.manage'), staffCtrl.orderDetail);
router.put('/orders/:id/process', requirePermission('orders.view', 'orders.manage'), staffCtrl.processOrder);

// C. Quản lý sản phẩm (theo quyền, không xóa)
router.get('/products', requirePermission('products.view', 'products.create', 'products.edit', 'products.images', 'products.price', 'products.manage'), staffCtrl.listProducts);
router.get('/products/:id', requirePermission('products.view', 'products.create', 'products.edit', 'products.images', 'products.price', 'products.manage'), staffCtrl.productDetail);
router.post('/products', requirePermission('products.create', 'products.manage'), staffCtrl.createProduct);
router.put('/products/:id', requirePermission('products.edit', 'products.images', 'products.price', 'products.manage'), staffCtrl.updateProduct);



router.get('/reviews', requirePermission('reviews.view', 'reviews.reply', 'reviews.moderate'), staffCtrl.listReviews);
router.post('/reviews/:id/report', requirePermission('reviews.view', 'reviews.reply', 'reviews.moderate'), staffCtrl.reportReview);
router.put('/reviews/:id/reply', requirePermission('reviews.reply', 'reviews.moderate'), staffCtrl.replyReview);


module.exports = router;
