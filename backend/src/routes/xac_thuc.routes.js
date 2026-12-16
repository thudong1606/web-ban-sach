const express = require('express');
const auth = require('../middleware/xac_thuc');
const controller = require('../controllers/xac_thuc.controller');

const router = express.Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.get('/me', auth(), controller.me);
router.put('/me', auth(), controller.updateProfile);
router.put('/password', auth(), controller.changePassword);

module.exports = router;
