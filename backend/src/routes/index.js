const express = require('express');
const categoryController = require('../controllers/danh_muc.controller');

const router = express.Router();

router.use('/auth', require('./xac_thuc.routes'));
router.use('/products', require('./san_pham.routes'));
router.use('/cart', require('./gio_hang.routes'));
router.use('/orders', require('./don_hang.routes'));
router.use('/admin', require('./quan_tri.routes'));
router.use('/staff', require('./nhan_vien.routes'));
router.use('/addresses', require('./dia_chi.routes'));
router.use('/favorites', require('./yeu_thich.routes'));
router.use('/reviews', require('./danh_gia.routes'));
router.get('/categories', categoryController.list);

module.exports = router;
