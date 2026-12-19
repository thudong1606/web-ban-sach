const express = require('express');
const db = require('../config/ket_noi_co_so_du_lieu');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/don_hang.controller');

const router = express.Router();

router.post('/lookup', async (req, res, next) => {
  try {
    const orderId = String(req.body.orderId || '').replace(/^#/, '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!orderId || !email) return res.status(400).json({ message: 'Vui lòng nhập mã đơn hàng và email.' });
    const [rows] = await db.execute(
      `SELECT d.ma, d.ten_nguoi_nhan, d.so_dien_thoai_nhan, d.trang_thai, d.tong_tien, d.ngay_tao
       FROM don_hang d
       JOIN nguoi_dung u ON u.ma = d.ma_nguoi_dung
       WHERE d.ma = ? AND LOWER(u.email) = ?`,
      [orderId, email]
    );
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy đơn hàng phù hợp.' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.post('/', auth(), controller.create);
router.get('/my', auth(), controller.myOrders);
router.get('/:id', auth(), controller.detail);
router.put('/:id/cancel', auth(), controller.cancel);

router.get('/admin/all', auth('admin', 'staff'), controller.adminList);
router.put('/admin/:id/status', auth('admin', 'staff'), controller.updateStatus);
router.delete('/admin/:id', auth('admin'), controller.remove);

module.exports = router;
