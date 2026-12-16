const db = require('../config/ket_noi_co_so_du_lieu');

class Category {
  static findAll() {
    return db.query(
      `SELECT c.*, p.name AS parent_name,
        (SELECT COUNT(*) FROM products pr WHERE pr.category_id = c.id) AS product_count
       FROM categories c
       LEFT JOIN categories p ON p.id = c.parent_id
       ORDER BY c.sort_order ASC, c.name ASC`
    );
  }
  static findById(id) {
    return db.execute('SELECT * FROM categories WHERE id=?', [id]);
  }
  static create({ name, slug, description, parent_id = null, sort_order = 0, is_active = true }) {
    return db.execute(
      'INSERT INTO categories(name,slug,description,parent_id,sort_order,is_active) VALUES(?,?,?,?,?,?)',
      [name, slug, description || null, parent_id || null, Number(sort_order) || 0, is_active !== false]
    );
  }
  static update(id, { name, slug, description, parent_id = null, sort_order = 0, is_active = true }) {
    return db.execute(
      'UPDATE categories SET name=?,slug=?,description=?,parent_id=?,sort_order=?,is_active=? WHERE id=?',
      [name, slug, description || null, parent_id || null, Number(sort_order) || 0, is_active !== false, id]
    );
  }
  static delete(id) {
    return db.execute('DELETE FROM categories WHERE id=?', [id]);
  }
}

module.exports = Category;
