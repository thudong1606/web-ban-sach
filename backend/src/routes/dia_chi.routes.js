const express = require('express');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/dia_chi.controller');

const router = express.Router();
router.use(auth('customer', 'staff', 'admin'));
router.get('/', controller.list);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
