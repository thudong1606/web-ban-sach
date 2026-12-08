const db = require('../config/database');

class Category {
  static findAll() { 
    return db.query('SELECT * FROM categories ORDER BY name'); 
  }
  static findById(id) { return db.execute('SELECT * FROM categories WHERE id=?', [id]); }
  static create({ name, slug, description }) { return db.execute('INSERT INTO categories(name,slug,description) VALUES(?,?,?)', [name, slug, description || null]); }
  static update(id, { name, slug, description }) { return db.execute('UPDATE categories SET name=?,slug=?,description=? WHERE id=?', [name, slug, description || null, id]); }
  static delete(id) { return db.execute('DELETE FROM categories WHERE id=?', [id]); }
}

module.exports = Category;
