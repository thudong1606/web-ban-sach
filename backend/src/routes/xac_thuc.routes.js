const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/ket_noi_co_so_du_lieu');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/xac_thuc.controller');

const router = express.Router();
const resetTokens = new Map();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.get('/me', auth(), controller.me);
router.put('/me', auth(), controller.updateProfile);
router.put('/password', auth(), controller.changePassword);

router.post('/forgot-password', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (email) {
      const [rows] = await db.execute('SELECT ma FROM nguoi_dung WHERE email=?', [email]);
      if (rows.length) {
        const token = crypto.randomBytes(24).toString('hex');
        resetTokens.set(token, { userId: rows[0].ma, expiresAt: Date.now() + 15 * 60 * 1000 });
      }
    }
    res.json({ message: 'Nếu email tồn tại, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.' });
  } catch (err) { next(err); }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const entry = resetTokens.get(token);
    if (!entry || entry.expiresAt < Date.now()) {
      return res.status(400).json({ message: 'Liên kết đã hết hạn hoặc được dùng. Hãy yêu cầu lại.' });
    }
    if (typeof password !== 'string' || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({ message: 'Mật khẩu cần ít nhất 8 ký tự gồm chữ và số.' });
    }
    const hash = await bcrypt.hash(password, 10);
    await db.execute('UPDATE nguoi_dung SET mat_khau_bam=? WHERE ma=?', [hash, entry.userId]);
    resetTokens.delete(token);
    res.json({ message: 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.' });
  } catch (err) { next(err); }
});

module.exports = router;
