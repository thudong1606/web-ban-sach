const db = require('../config/ket_noi_co_so_du_lieu');
const Product = require('../models/SanPham');

const slugify = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

async function validateProduct(req, res, body) {
  const name = String(body.name || '').trim();
  const sku = String(body.sku || '').trim().toUpperCase();
  const price = Number(body.price);
  const originalPrice = body.original_price == null || body.original_price === '' ? null : Number(body.original_price);
  const promoPrice = body.promo_price == null || body.promo_price === '' ? null : Number(body.promo_price);
  const stock = Number(body.stock);

  if (!name) return 'Tên sản phẩm không được để trống.';
  if (!sku) return 'Mã SKU không được để trống.';
  if (!Number.isFinite(price) || price <= 0) return 'Giá bán phải lớn hơn 0.';
  if (originalPrice != null && (!Number.isFinite(originalPrice) || originalPrice < price)) return 'Giá niêm yết không hợp lệ.';
  if (promoPrice != null && (!Number.isFinite(promoPrice) || promoPrice <= 0 || promoPrice > (originalPrice || price))) return 'Giá khuyến mãi không hợp lệ.';
  if (!Number.isInteger(stock) || stock < 0) return 'Số lượng tồn kho không được âm.';
  if (body.category_id) {
    const [categories] = await db.execute('SELECT id FROM categories WHERE id=?', [body.category_id]);
    if (!categories.length) return 'Danh mục sản phẩm không hợp lệ.';
  }

  const [skuRows] = await db.execute('SELECT id FROM products WHERE sku=? AND id<>?', [sku, Number(req.params?.id || 0)]);
  if (skuRows.length) return 'Mã SKU đã tồn tại.';
  return null;
}

async function list(req, res, next) {
  try {
    const filters = { ...req.query, isNew: req.query.new };
    const [rows] = await Product.findAll(filters);
    const [countRows] = await Product.count(filters);
    const limit = Number(req.query.limit) > 0 ? Math.min(Number(req.query.limit), 100) : 10;
    const page = Number(req.query.page) > 0 ? Number(req.query.page) : 1;
    const data = rows.map((product) => ({
      ...product,
      price: Number(product.price),
      original_price: product.original_price == null ? null : Number(product.original_price),
      stock: Number(product.stock),
      image: product.image_url || null
    }));
    res.json({
      success: true,
      message: 'Lấy danh sách sản phẩm thành công',
      data,
      pagination: { page, limit, total: countRows[0].total }
    });
  } catch (error) { next(error); }
}
async function filters(req, res, next) {
  try { const [[categoryRows], [brandRows]] = await Product.filters(); res.json({ categories: categoryRows, brands: brandRows.map((row) => row.brand).filter(Boolean) }); } catch (error) { next(error); }
}
async function detail(req, res, next) {
  try {
    const [rows] = await Product.findBySlug(req.params.slug);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    const [images] = await Product.findImages(rows[0].id);
    res.json({ ...rows[0], images });
  } catch (error) { next(error); }
}
async function adminList(req, res, next) {
  try {
    const [rows] = await Product.findAllAdmin();
    res.json({ success: true, data: rows.map((product) => ({ ...product, price: Number(product.price), original_price: product.original_price == null ? null : Number(product.original_price), promo_price: product.promo_price == null ? null : Number(product.promo_price), stock: Number(product.stock) })) });
  } catch (error) { next(error); }
}
async function adminDetail(req, res, next) {
  try {
    const [rows] = await db.execute(`SELECT p.*,c.name category_name,c.slug category_slug FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.id=?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    const [images] = await Product.findImages(rows[0].id);
    res.json({ ...rows[0], images });
  } catch (error) { next(error); }
}
async function create(req, res, next) {
  try {
    const validationError = await validateProduct(req, res, req.body);
    if (validationError) return res.status(400).json({ message: validationError });
    const payload = { ...req.body, name: String(req.body.name).trim(), sku: String(req.body.sku).trim().toUpperCase(), slug: req.body.slug ? slugify(req.body.slug) : slugify(req.body.name) };
    const [result] = await Product.create(payload);
    res.status(201).json({ id: result.insertId, message: 'Thêm sản phẩm thành công.' });
  } catch (error) { next(error); }
}
async function update(req, res, next) {
  try {
    const validationError = await validateProduct(req, res, req.body);
    if (validationError) return res.status(400).json({ message: validationError });
    const payload = { ...req.body, name: String(req.body.name).trim(), sku: String(req.body.sku).trim().toUpperCase(), slug: req.body.slug ? slugify(req.body.slug) : slugify(req.body.name) };
    await Product.update(req.params.id, payload);
    res.json({ message: 'Cập nhật sản phẩm thành công.' });
  } catch (error) { next(error); }
}
async function remove(req, res, next) {
  try {
    const [orders] = await db.execute('SELECT id FROM order_items WHERE product_id=? LIMIT 1', [req.params.id]);
    if (orders.length) {
      await db.execute('UPDATE products SET is_active=FALSE WHERE id=?', [req.params.id]);
      return res.json({ message: 'Sản phẩm đã có giao dịch nên được ngừng kinh doanh thay vì xóa.' });
    }
    await Product.delete(req.params.id);
    res.json({ message: 'Đã ngừng kinh doanh sản phẩm.' });
  } catch (error) { next(error); }
}
async function saveImages(req, res, next) {
  try {
    const images = req.body.images;
    if (!Array.isArray(images) || images.length > 20 || images.some((image) => typeof image !== 'string' && (!image || typeof image !== 'object' || Array.isArray(image)))) {
      return res.status(400).json({ success: false, code: 'INVALID_IMAGES', message: 'images phai la mang toi da 20 URL hoac doi tuong image_url.' });
    }
    const [products] = await db.execute('SELECT id FROM products WHERE id=?', [req.params.id]);
    if (!products.length) return res.status(404).json({ success: false, code: 'PRODUCT_NOT_FOUND', message: 'Khong tim thay san pham.' });
    const normalized = images.map((image) => String(typeof image === 'string' ? image : image.image_url || '').trim());
    if (normalized.some((url) => !url || url.length > 500)) {
      return res.status(400).json({ success: false, code: 'INVALID_IMAGE_URL', message: 'Moi URL hinh anh phai co do dai tu 1 den 500 ky tu.' });
    }
    await db.execute('DELETE FROM product_images WHERE product_id=?', [req.params.id]);
    for (let index = 0; index < normalized.length; index += 1) {
      await db.execute('INSERT INTO product_images(product_id,image_url,is_primary,sort_order) VALUES(?,?,?,?)', [req.params.id, normalized[index], index === 0 ? 1 : 0, index]);
    }
    return res.json({ success: true, message: 'Da cap nhat hinh anh san pham.' });
  } catch (error) { next(error); }
}
module.exports = { list, filters, detail, adminList, adminDetail, create, update, remove, saveImages };
