const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/cart.controller');

const router = express.Router();
router.use(auth());

router.get('/', controller.list);
router.post('/', controller.add);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
