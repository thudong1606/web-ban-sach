const db = require('../config/ket_noi_co_so_du_lieu');

class Product {
  static findAll(filters = {}) {
    const { search, category, brand, minPrice, maxPrice, sort, inStock } = filters;
    const where = ['p.is_active=TRUE']; const params = [];
    if (search) { where.push('(p.name LIKE ? OR p.slug LIKE ? OR p.brand LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (category) { where.push('c.slug=?'); params.push(category); }
    if (brand) { where.push('p.brand=?'); params.push(brand); }
    if (minPrice) { where.push('p.price>=?'); params.push(minPrice); }
    if (maxPrice) { where.push('p.price<=?'); params.push(maxPrice); }
    if (inStock === 'true' || inStock === true) where.push('p.stock>0');
    const order = sort === 'price_desc' ? 'p.price DESC' : sort === 'price_asc' ? 'p.price ASC' : sort === 'popular' ? '(SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND o.status<>\'cancelled\') DESC,p.created_at DESC' : sort === 'sale' ? '(COALESCE(p.original_price,p.price)-p.price) DESC,p.created_at DESC' : 'p.created_at DESC';
    const requestedLimit = Math.floor(Number(filters.limit));
    const limit = requestedLimit > 0 ? Math.min(requestedLimit, 100) : 10;
    const requestedPage = Math.floor(Number(filters.page));
    const page = requestedPage > 0 ? Math.min(requestedPage, 100000) : 1;
    const offset = (page - 1) * limit;
    return db.execute(`SELECT p.*,JSON_UNQUOTE(JSON_EXTRACT(p.image_list,'$[0]')) image_url,c.name category_name,c.slug category_slug,
      (SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND o.status<>'cancelled') sold_count
      FROM products p LEFT JOIN categories c ON c.id=p.category_id
      WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`, params);
  }
  static findBySlug(slug) {
    return db.execute(`SELECT p.*,c.name category_name,c.slug category_slug,
      (SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND o.status<>'cancelled') sold_count
      FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.slug=? AND p.is_active=TRUE`, [slug]);
  }
  static findImages(productId) {
    return db.execute('SELECT image_list FROM products WHERE id=?', [productId]);
  }
  static filters() {
    return Promise.all([
      db.query('SELECT * FROM categories ORDER BY name'),
      db.query('SELECT DISTINCT brand FROM products WHERE is_active=TRUE AND brand IS NOT NULL ORDER BY brand')
    ]);
  }
  static create(product) {
    return db.execute(`INSERT INTO products(category_id,name,slug,sku,brand,description,price,original_price,promo_price,stock,image_list,is_active)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`, [product.category_id || null, product.name, product.slug, product.sku, product.brand || null, product.description || null, product.price, product.original_price || null, product.promo_price || null, product.stock || 0, JSON.stringify(product.images || []), product.is_active !== false ? 1 : 0]);
  }
  static update(id, product) {
    return db.execute(`UPDATE products SET category_id=?,name=?,slug=?,sku=?,brand=?,description=?,price=?,original_price=?,promo_price=?,stock=?,image_list=?,is_active=? WHERE id=?`, [product.category_id || null, product.name, product.slug, product.sku, product.brand || null, product.description || null, product.price, product.original_price || null, product.promo_price || null, product.stock || 0, JSON.stringify(product.images || []), product.is_active !== false ? 1 : 0, id]);
  }
  static delete(id) {
    return db.execute('UPDATE products SET is_active=FALSE WHERE id=?', [id]);
  }
  static count(filters = {}) {
    const { search, category, brand, minPrice, maxPrice, inStock } = filters;
    const where = ['p.is_active=TRUE']; const params = [];
    if (search) { where.push('(p.name LIKE ? OR p.slug LIKE ? OR p.brand LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (category) { where.push('c.slug=?'); params.push(category); }
    if (brand) { where.push('p.brand=?'); params.push(brand); }
    if (minPrice) { where.push('p.price>=?'); params.push(minPrice); }
    if (maxPrice) { where.push('p.price<=?'); params.push(maxPrice); }
    if (inStock === 'true' || inStock === true) where.push('p.stock>0');
    return db.execute(`SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE ${where.join(' AND ')}`, params);
  }
  static findAllAdmin() {
    return db.execute(`SELECT p.*,JSON_UNQUOTE(JSON_EXTRACT(p.image_list,'$[0]')) image_url,c.name category_name,c.slug category_slug,
      (SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=p.id AND o.status<>'cancelled') sold_count
      FROM products p LEFT JOIN categories c ON c.id=p.category_id
      ORDER BY p.updated_at DESC,p.id DESC`);
  }
}

module.exports = Product;
