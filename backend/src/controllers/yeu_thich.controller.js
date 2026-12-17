const db = require('../config/ket_noi_co_so_du_lieu');

async function list(req, res, next) {
  try {
    const [rows] = await db.execute(`SELECT p.id,p.name,p.slug,p.brand,p.price,p.original_price,p.stock,
      JSON_UNQUOTE(JSON_EXTRACT(p.image_list,'$[0]')) image_url,c.name category_name
      FROM favorites f JOIN products p ON p.id=f.product_id LEFT JOIN categories c ON c.id=p.category_id
      WHERE f.user_id=? AND p.is_active=TRUE ORDER BY f.created_at DESC`, [req.user.id]);
    return res.json(rows.map((row) => ({ ...row, price: Number(row.price), original_price: row.original_price == null ? null : Number(row.original_price), stock: Number(row.stock), image: row.image_url })));
  } catch (error) { return next(error); }
}

async function add(req, res, next) {
  try {
    const productId = Number(req.body.product_id ?? req.body.productId);
    if (!Number.isSafeInteger(productId) || productId < 1) return res.status(400).json({ message: 'Mã sách không hợp lệ.' });
    const [products] = await db.execute('SELECT id FROM products WHERE id=? AND is_active=TRUE', [productId]);
    if (!products.length) return res.status(404).json({ message: 'Không tìm thấy sách.' });
    await db.execute('INSERT IGNORE INTO favorites(user_id,product_id) VALUES(?,?)', [req.user.id, productId]);
    return res.status(201).json({ success: true, message: 'Đã lưu sách yêu thích.' });
  } catch (error) { return next(error); }
}

async function remove(req, res, next) {
  try {
    const productId = Number(req.params.productId);
    if (!Number.isSafeInteger(productId) || productId < 1) return res.status(400).json({ message: 'Mã sách không hợp lệ.' });
    await db.execute('DELETE FROM favorites WHERE user_id=? AND product_id=?', [req.user.id, productId]);
    return res.json({ success: true, message: 'Đã bỏ sách khỏi yêu thích.' });
  } catch (error) { return next(error); }
}

module.exports = { list, add, remove };
