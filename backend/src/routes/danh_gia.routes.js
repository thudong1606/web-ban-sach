const express = require('express');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/danh_gia.controller');

const router = express.Router();
router.get('/product/:productId', controller.listByProduct);
router.get('/eligible-orders/:productId', auth('customer'), controller.eligibleOrders);
router.post('/', auth('customer'), controller.create);

module.exports = router;
