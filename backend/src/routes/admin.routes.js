const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/admin.controller');
const usersCtrl = require('../controllers/adminUsers.controller');
const opsCtrl = require('../controllers/adminOperations.controller');

const router = express.Router();

// A. Dashboard
router.get('/stats', auth('admin'), controller.stats);
router.get('/dashboard', auth('admin', 'staff'), controller.dashboard);

// B. Accounts & C. Staff
router.get('/accounts', auth('admin'), usersCtrl.listAccounts);
router.get('/accounts/:id', auth('admin'), usersCtrl.accountDetail);
router.post('/accounts', auth('admin'), usersCtrl.createAccount);
router.put('/accounts/:id', auth('admin'), usersCtrl.updateAccount);
router.patch('/accounts/:id/status', auth('admin'), usersCtrl.updateAccountStatus);
router.post('/accounts/:id/reset-password', auth('admin'), usersCtrl.resetPassword);

router.get('/staff', auth('admin'), usersCtrl.listStaff);
router.put('/staff/:id/permissions', auth('admin'), usersCtrl.updateStaffPermissions);
router.patch('/staff/:id/work-status', auth('admin'), usersCtrl.updateWorkStatus);
router.get('/staff/:id/activity', auth('admin'), usersCtrl.staffActivity);

// Legacy user routes (kept for backwards compatibility)
router.get('/users', auth('admin'), usersCtrl.listAccounts);
router.put('/users/:id', auth('admin'), usersCtrl.updateAccount);
router.delete('/users/:id', auth('admin'), (req, res, next) => {
  req.body = { status: 'locked' };
  return usersCtrl.updateAccountStatus(req, res, next);
});

// E. Categories & Brands
router.get('/categories', auth('admin', 'staff'), controller.categories);
router.post('/categories', auth('admin', 'staff'), controller.createCategory);
router.put('/categories/:id', auth('admin', 'staff'), controller.updateCategory);
router.delete('/categories/:id', auth('admin'), controller.deleteCategory);
router.put('/categories/:id/products', auth('admin', 'staff'), controller.assignCategoryProducts);

router.get('/brands', auth('admin', 'staff'), controller.brands);
router.post('/brands', auth('admin', 'staff'), controller.createBrand);
router.put('/brands/:id', auth('admin', 'staff'), controller.updateBrand);
router.delete('/brands/:id', auth('admin'), controller.deleteBrand);

// F. Orders
router.get('/orders', auth('admin', 'staff'), opsCtrl.listOrders);
router.get('/orders/:id', auth('admin', 'staff'), opsCtrl.orderDetail);
router.put('/orders/:id/status', auth('admin', 'staff'), opsCtrl.updateOrderStatus);
router.put('/orders/:id/assign', auth('admin', 'staff'), opsCtrl.assignOrderStaff);
router.put('/orders/:id/payment', auth('admin', 'staff'), opsCtrl.updateOrderPayment);
router.put('/orders/:id/return', auth('admin', 'staff'), opsCtrl.handleOrderReturn);

// G. Inventory
router.get('/inventory', auth('admin', 'staff'), opsCtrl.listInventory);
router.get('/inventory/transactions', auth('admin', 'staff'), opsCtrl.listInventoryTransactions);
router.post('/inventory/transactions', auth('admin', 'staff'), opsCtrl.createInventoryTransaction);
router.put('/inventory/threshold', auth('admin', 'staff'), opsCtrl.updateLowStockThreshold);

// H. Promotions & Coupons
router.get('/coupons', auth('admin', 'staff'), controller.coupons);
router.post('/coupons', auth('admin', 'staff'), controller.createCoupon);
router.put('/coupons/:id', auth('admin', 'staff'), controller.updateCoupon);
router.delete('/coupons/:id', auth('admin'), controller.deleteCoupon);

// I. Reviews Moderation
router.get('/reviews', auth('admin', 'staff'), opsCtrl.listReviews);
router.put('/reviews/:id/moderate', auth('admin', 'staff'), opsCtrl.moderateReview);
router.put('/reviews/:id/reply', auth('admin', 'staff'), opsCtrl.replyReview);

// J. Website Content & Banners
router.get('/content', auth('admin', 'staff'), opsCtrl.getContent);
router.put('/content/:key', auth('admin', 'staff'), opsCtrl.updateContent);
router.post('/banners', auth('admin', 'staff'), opsCtrl.createBanner);
router.put('/banners/:id', auth('admin', 'staff'), opsCtrl.updateBanner);
router.delete('/banners/:id', auth('admin'), opsCtrl.deleteBanner);

// K. Reports
router.get('/reports', auth('admin', 'staff'), opsCtrl.reports);

module.exports = router;
