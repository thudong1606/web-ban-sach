const express = require('express');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/san_pham.controller');

const router = express.Router();

router.get('/', controller.list);
router.get('/filters', controller.filters);
router.get('/admin/list', auth('admin'), controller.adminList);
router.get('/admin/:id', auth('admin'), controller.adminDetail);
router.get('/:slug', controller.detail);

// Quản trị viên và nhân viên được quản lý sản phẩm.
router.post('/', auth('admin'), controller.create);
router.put('/:id', auth('admin'), controller.update);
router.put('/:id/images', auth('admin'), controller.saveImages);
router.delete('/:id', auth('admin'), controller.remove);

module.exports = router;
