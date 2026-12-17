const express = require('express');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/yeu_thich.controller');

const router = express.Router();
router.use(auth('customer'));
router.get('/', controller.list);
router.post('/', controller.add);
router.delete('/:productId', controller.remove);

module.exports = router;
