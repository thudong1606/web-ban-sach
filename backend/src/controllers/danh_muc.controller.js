const Category = require('../models/DanhMuc');

async function list(req, res, next) {
  try {
    const [rows] = await Category.findAll();
    return res.json(rows);
  } catch (error) { return next(error); }
}

module.exports = { list };
