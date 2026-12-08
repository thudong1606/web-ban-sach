const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/product.controller');

const router = express.Router();

router.get('/', controller.list);
router.get('/filters', controller.filters);
router.get('/admin/list', auth('admin', 'staff'), controller.adminList);
router.get('/admin/:id', auth('admin', 'staff'), controller.adminDetail);
router.get('/:slug', controller.detail);

// Quản trị viên và nhân viên được quản lý sản phẩm.
router.post('/', auth('admin', 'staff'), controller.create);
router.put('/:id', auth('admin', 'staff'), controller.update);
router.put('/:id/images', auth('admin', 'staff'), controller.saveImages);
router.delete('/:id', auth('admin'), controller.remove);

module.exports = router;
