const db = require('../config/ket_noi_co_so_du_lieu');

class Product {
  static findAll(filters = {}) {
    const { search, category, brand, minPrice, maxPrice, sort } = filters;
    const where = ['p.is_active=TRUE']; const params = [];
    if (search) { where.push('(p.name LIKE ? OR p.slug LIKE ? OR p.brand LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (category) { where.push('c.slug=?'); params.push(category); }
    if (brand) { where.push('p.brand=?'); params.push(brand); }
    if (minPrice) { where.push('p.price>=?'); params.push(minPrice); }
    if (maxPrice) { where.push('p.price<=?'); params.push(maxPrice); }
    const order = sort === 'price_desc' ? 'p.price DESC' : sort === 'price_asc' ? 'p.price ASC' : sort === 'popular' ? 'p.is_bestseller DESC,p.created_at DESC' : 'p.created_at DESC';
    const limit = Number(filters.limit) > 0 ? Math.min(Number(filters.limit), 100) : 10;
    const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
    const offset = (page - 1) * limit;
    params.push(limit, offset);
    return db.execute(`SELECT p.*,c.name category_name,c.slug category_slug,
      (SELECT image_url FROM product_images pi WHERE pi.product_id=p.id ORDER BY is_primary DESC,sort_order LIMIT 1) image_url
      FROM products p LEFT JOIN categories c ON c.id=p.category_id
      WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`, params);
  }
  static findBySlug(slug) {
    return db.execute(`SELECT p.*,c.name category_name,c.slug category_slug FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.slug=? AND p.is_active=TRUE`, [slug]);
  }
  static findImages(productId) {
    return db.execute('SELECT * FROM product_images WHERE product_id=? ORDER BY is_primary DESC,sort_order', [productId]);
  }
  static filters() {
    return Promise.all([
      db.query('SELECT * FROM categories ORDER BY name'),
      db.query('SELECT DISTINCT brand FROM products WHERE is_active=TRUE AND brand IS NOT NULL ORDER BY brand')
    ]);
  }
  static create(product) {
    return db.execute(`INSERT INTO products(category_id,name,slug,sku,brand,description,price,original_price,promo_price,stock,is_bestseller,is_active)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`, [product.category_id || null, product.name, product.slug, product.sku, product.brand || null, product.description || null, product.price, product.original_price || null, product.promo_price || null, product.stock || 0, product.is_bestseller ? 1 : 0, product.is_active !== false ? 1 : 0]);
  }
  static update(id, product) {
    return db.execute(`UPDATE products SET category_id=?,name=?,slug=?,sku=?,brand=?,description=?,price=?,original_price=?,promo_price=?,stock=?,is_bestseller=?,is_active=? WHERE id=?`, [product.category_id || null, product.name, product.slug, product.sku, product.brand || null, product.description || null, product.price, product.original_price || null, product.promo_price || null, product.stock || 0, product.is_bestseller ? 1 : 0, product.is_active !== false ? 1 : 0, id]);
  }
  static delete(id) {
    return db.execute('UPDATE products SET is_active=FALSE WHERE id=?', [id]);
  }
  static count(filters = {}) {
    const { search, category, brand, minPrice, maxPrice } = filters;
    const where = ['p.is_active=TRUE']; const params = [];
    if (search) { where.push('(p.name LIKE ? OR p.slug LIKE ? OR p.brand LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (category) { where.push('c.slug=?'); params.push(category); }
    if (brand) { where.push('p.brand=?'); params.push(brand); }
    if (minPrice) { where.push('p.price>=?'); params.push(minPrice); }
    if (maxPrice) { where.push('p.price<=?'); params.push(maxPrice); }
    return db.execute(`SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE ${where.join(' AND ')}`, params);
  }
  static findAllAdmin() {
    return db.execute(`SELECT p.*,c.name category_name,c.slug category_slug,
      (SELECT image_url FROM product_images pi WHERE pi.product_id=p.id ORDER BY is_primary DESC,sort_order LIMIT 1) image_url
      FROM products p LEFT JOIN categories c ON c.id=p.category_id
      ORDER BY p.updated_at DESC,p.id DESC`);
  }
}

module.exports = Product;
