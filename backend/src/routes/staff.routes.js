const express = require('express');
const auth = require('../middleware/auth');
const { loadPermissions, requirePermission } = require('../middleware/permission');
const staffCtrl = require('../controllers/staff.controller');
const opsCtrl = require('../controllers/adminOperations.controller');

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

// D. Quản lý kho (theo quyền)
router.get('/inventory', requirePermission('inventory.view', 'inventory.alerts', 'inventory.manage'), opsCtrl.listInventory);
router.get('/inventory/transactions', requirePermission('inventory.view', 'inventory.manage'), opsCtrl.listInventoryTransactions);
router.post('/inventory/transactions', requirePermission('inventory.manage'), opsCtrl.createInventoryTransaction);

// E. Chăm sóc khách hàng
router.get('/support/customers', requirePermission('support.manage'), staffCtrl.searchCustomersForSupport);
router.get('/support/tickets', requirePermission('support.manage'), staffCtrl.listSupportTickets);
router.post('/support/tickets', requirePermission('support.manage'), staffCtrl.createSupportTicket);
router.put('/support/tickets/:id', requirePermission('support.manage'), staffCtrl.replySupportTicket);

// F. Quản lý đánh giá (xem, tiếp nhận báo cáo, phản hồi theo quyền - không xóa/sửa)
router.get('/reviews', requirePermission('reviews.view', 'reviews.reply', 'reviews.moderate'), staffCtrl.listReviews);
router.post('/reviews/:id/report', requirePermission('reviews.view', 'reviews.reply', 'reviews.moderate'), staffCtrl.reportReview);
router.put('/reviews/:id/reply', requirePermission('reviews.reply', 'reviews.moderate'), staffCtrl.replyReview);

// G. Báo cáo công việc cá nhân
router.get('/performance', staffCtrl.performance);

module.exports = router;
