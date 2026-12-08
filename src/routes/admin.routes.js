const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/admin.controller');

const router = express.Router();

router.get('/stats', auth('admin'), controller.stats);
router.get('/users', auth('admin'), controller.users);
router.put('/users/:id', auth('admin'), controller.updateUser);
router.delete('/users/:id', auth('admin'), controller.deleteUser);

router.get('/categories', auth('admin', 'staff'), controller.categories);
router.post('/categories', auth('admin', 'staff'), controller.createCategory);
router.put('/categories/:id', auth('admin', 'staff'), controller.updateCategory);
router.delete('/categories/:id', auth('admin'), controller.deleteCategory);

router.get('/coupons', auth('admin'), controller.coupons);
router.post('/coupons', auth('admin'), controller.createCoupon);
router.put('/coupons/:id', auth('admin'), controller.updateCoupon);
router.delete('/coupons/:id', auth('admin'), controller.deleteCoupon);

module.exports = router;
