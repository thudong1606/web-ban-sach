const express = require('express');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/don_hang.controller');

const router = express.Router();

router.post('/', auth(), controller.create);
router.get('/my', auth(), controller.myOrders);
router.get('/:id', auth(), controller.detail);
router.put('/:id/cancel', auth(), controller.cancel);

router.get('/admin/all', auth('admin', 'staff'), controller.adminList);
router.put('/admin/:id/status', auth('admin', 'staff'), controller.updateStatus);
router.delete('/admin/:id', auth('admin'), controller.remove);

module.exports = router;
