const db = require('../config/ket_noi_co_so_du_lieu');

async function list(req, res, next) {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC,created_at DESC',
      [req.user.id]
    );
    return res.json(rows);
  } catch (error) { return next(error); }
}

async function create(req, res, next) {
  try {
    const { recipient_name, phone, address_line } = req.body;
    const isDefault = [true, 1, '1'].includes(req.body.is_default);
    if (typeof recipient_name !== 'string' || !recipient_name.trim() || recipient_name.trim().length > 100 ||
        typeof phone !== 'string' || !phone.trim() || phone.trim().length > 20 ||
        typeof address_line !== 'string' || !address_line.trim() || address_line.trim().length > 2000) {
      return res.status(400).json({ success: false, code: 'INVALID_ADDRESS', message: 'Ten nguoi nhan, so dien thoai hoac dia chi khong hop le.' });
    }
    if (isDefault) await db.execute('UPDATE addresses SET is_default=FALSE WHERE user_id=?', [req.user.id]);
    const [result] = await db.execute(
      'INSERT INTO addresses(user_id,recipient_name,phone,address_line,is_default) VALUES(?,?,?,?,?)',
      [req.user.id, recipient_name.trim(), phone.trim(), address_line.trim(), isDefault ? 1 : 0]
    );
    return res.status(201).json({ success: true, id: result.insertId, message: 'Da them dia chi.' });
  } catch (error) { return next(error); }
}

async function update(req, res, next) {
  try {
    const addressId = Number(req.params.id);
    const { recipient_name, phone, address_line } = req.body;
    const isDefault = [true, 1, '1'].includes(req.body.is_default);
    if (!Number.isSafeInteger(addressId) || addressId < 1 ||
        typeof recipient_name !== 'string' || !recipient_name.trim() || recipient_name.trim().length > 100 ||
        typeof phone !== 'string' || !phone.trim() || phone.trim().length > 20 ||
        typeof address_line !== 'string' || !address_line.trim() || address_line.trim().length > 2000) {
      return res.status(400).json({ success: false, code: 'INVALID_ADDRESS', message: 'Ma dia chi, ten nguoi nhan, so dien thoai hoac dia chi khong hop le.' });
    }
    if (isDefault) await db.execute('UPDATE addresses SET is_default=FALSE WHERE user_id=?', [req.user.id]);
    const [result] = await db.execute(
      'UPDATE addresses SET recipient_name=?,phone=?,address_line=?,is_default=? WHERE id=? AND user_id=?',
      [recipient_name.trim(), phone.trim(), address_line.trim(), isDefault ? 1 : 0, addressId, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, code: 'ADDRESS_NOT_FOUND', message: 'Khong tim thay dia chi.' });
    return res.json({ success: true, message: 'Da cap nhat dia chi.' });
  } catch (error) { return next(error); }
}

async function remove(req, res, next) {
  try {
    const addressId = Number(req.params.id);
    if (!Number.isSafeInteger(addressId) || addressId < 1) {
      return res.status(400).json({ success: false, code: 'INVALID_ADDRESS_ID', message: 'Ma dia chi khong hop le.' });
    }
    const [result] = await db.execute('DELETE FROM addresses WHERE id=? AND user_id=?', [addressId, req.user.id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, code: 'ADDRESS_NOT_FOUND', message: 'Khong tim thay dia chi.' });
    return res.json({ success: true, message: 'Da xoa dia chi.' });
  } catch (error) { return next(error); }
}

module.exports = { list, create, update, remove };
