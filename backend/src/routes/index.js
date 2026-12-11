const express = require('express');
const Category = require('../models/Category');
const { getPublicContent } = require('../controllers/adminOperations.controller');

const router = express.Router();

router.get('/health', async (req, res, next) => {
  try {
    await require('../config/database').query('SELECT 1');
    res.json({ success: true, status: 'ok', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

router.use('/auth', require('./auth.routes'));
router.use('/products', require('./product.routes'));
router.use('/cart', require('./cart.routes'));
router.use('/orders', require('./order.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/staff', require('./staff.routes'));
router.use('/addresses', require('./address.routes'));
router.use('/reviews', require('./review.routes'));
router.use('/chat', require('./chat.routes'));
router.get('/content', getPublicContent);
router.get('/categories', async (req, res, next) => {
  try { const [rows] = await Category.findAll(); res.json(rows); }
  catch (error) { next(error); }
});

module.exports = router;
