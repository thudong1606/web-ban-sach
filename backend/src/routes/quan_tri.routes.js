const express = require('express');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/quan_tri.controller');
const usersCtrl = require('../controllers/nguoi_dung_quan_tri.controller');
const opsCtrl = require('../controllers/thao_tac_quan_tri.controller');

const router = express.Router();

// A. Dashboard
router.get('/stats', auth('admin'), controller.stats);
router.get('/dashboard', auth('admin'), controller.dashboard);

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
router.get('/staff/:id/orders/history', auth('admin'), usersCtrl.staffOrderHistory);

// Legacy user routes (kept for backwards compatibility)
router.get('/users', auth('admin'), usersCtrl.listAccounts);
router.put('/users/:id', auth('admin'), usersCtrl.updateAccount);
router.delete('/users/:id', auth('admin'), (req, res, next) => {
  req.body = { status: 'locked' };
  return usersCtrl.updateAccountStatus(req, res, next);
});

// E. Categories & Brands
router.get('/categories', auth('admin'), controller.categories);
router.post('/categories', auth('admin'), controller.createCategory);
router.put('/categories/:id', auth('admin'), controller.updateCategory);
router.delete('/categories/:id', auth('admin'), controller.deleteCategory);
router.put('/categories/:id/products', auth('admin'), controller.assignCategoryProducts);


// F. Orders
router.get('/orders', auth('admin'), opsCtrl.listOrders);
router.get('/orders/:id', auth('admin'), opsCtrl.orderDetail);
router.put('/orders/:id/assign', auth('admin'), opsCtrl.assignOrderStaff);
router.put('/orders/:id/status', auth('admin'), opsCtrl.updateOrderStatus);
router.put('/orders/:id/payment', auth('admin'), opsCtrl.updateOrderPayment);

// G. Inventory

// H. Promotions & Coupons
router.get('/coupons', auth('admin'), controller.coupons);
router.post('/coupons', auth('admin'), controller.createCoupon);
router.put('/coupons/:id', auth('admin'), controller.updateCoupon);
router.delete('/coupons/:id', auth('admin'), controller.deleteCoupon);

// I. Reviews Moderation
router.get('/reviews', auth('admin'), opsCtrl.listReviews);
router.put('/reviews/:id/moderate', auth('admin'), opsCtrl.moderateReview);
router.put('/reviews/:id/reply', auth('admin'), opsCtrl.replyReview);

// J. Website Content & Banners

// K. Reports
router.get('/reports', auth('admin'), opsCtrl.reports);

module.exports = router;
