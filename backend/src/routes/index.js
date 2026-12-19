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
router.get('/coupons/available', async (req, res, next) => {
  try {
    const db = require('../config/ket_noi_co_so_du_lieu');
    const [rows] = await db.query(
      `SELECT ma, ma_code, loai_giam, gia_tri_giam, don_toi_thieu, gioi_han_luot, da_dung, ngay_bat_dau, ngay_het_han
       FROM ma_giam_gia
       WHERE dang_hoat_dong = TRUE
         AND (ngay_bat_dau IS NULL OR ngay_bat_dau <= NOW())
         AND (ngay_het_han IS NULL OR ngay_het_han >= NOW())
         AND (gioi_han_luot IS NULL OR da_dung < gioi_han_luot)
       ORDER BY gia_tri_giam DESC`
    );
    res.json(rows);
  } catch (err) { next(err); }
});
router.get('/categories', categoryController.list);

module.exports = router;
