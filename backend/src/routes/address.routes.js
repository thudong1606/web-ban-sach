const express = require('express');
const db = require('../config/ket_noi_co_so_du_lieu');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth('customer', 'staff', 'admin'));

router.get('/', async (req, res, next) => {
  try { const [rows] = await db.execute('SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC,created_at DESC', [req.user.id]); res.json(rows); } catch (error) { next(error); }
});
router.post('/', async (req, res, next) => {
  try {
    const { recipient_name, phone, address_line, is_default } = req.body;
    if (!recipient_name || !phone || !address_line) return res.status(400).json({ message: 'Thiếu thông tin địa chỉ.' });
    if (is_default) await db.execute('UPDATE addresses SET is_default=FALSE WHERE user_id=?', [req.user.id]);
    const [result] = await db.execute('INSERT INTO addresses(user_id,recipient_name,phone,address_line,is_default) VALUES(?,?,?,?,?)', [req.user.id, recipient_name, phone, address_line, is_default ? 1 : 0]);
    res.status(201).json({ id: result.insertId, message: 'Đã thêm địa chỉ.' });
  } catch (error) { next(error); }
});
router.put('/:id', async (req, res, next) => {
  try {
    if (req.body.is_default) await db.execute('UPDATE addresses SET is_default=FALSE WHERE user_id=?', [req.user.id]);
    await db.execute('UPDATE addresses SET recipient_name=?,phone=?,address_line=?,is_default=? WHERE id=? AND user_id=?', [req.body.recipient_name, req.body.phone, req.body.address_line, req.body.is_default ? 1 : 0, req.params.id, req.user.id]);
    res.json({ message: 'Cập nhật địa chỉ thành công.' });
  } catch (error) { next(error); }
});
router.delete('/:id', async (req, res, next) => {
  try { await db.execute('DELETE FROM addresses WHERE id=? AND user_id=?', [req.params.id, req.user.id]); res.json({ message: 'Đã xóa địa chỉ.' }); } catch (error) { next(error); }
});
module.exports = router;
