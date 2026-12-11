const express = require('express');
const db = require('../config/ket_noi_co_so_du_lieu');
const auth = require('../middleware/auth');
const aiChat = require('../services/aiChat.service');

const router = express.Router();

router.post('/recommend', async (req, res, next) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung cần tư vấn.' });
    }
    const result = await aiChat.runRecommendation({
      message,
      history: req.body?.history || []
    });
    res.json({
      success: true,
      engine: result.engine,
      model: result.model,
      message: result.message,
      intent: result.intent || null,
      data: result.data
    });
  } catch (error) {
    next(error);
  }
});

router.get('/training', auth('admin', 'staff'), async (req, res, next) => {
  try {
    const [categories] = await db.query('SELECT id, name, slug FROM categories ORDER BY name');
    const [[productStat]] = await db.query(
      'SELECT COUNT(*) AS totalActive FROM products WHERE is_active=TRUE'
    );
    res.json({
      success: true,
      config: aiChat.getPublicConfig(),
      training: aiChat.loadTraining(),
      categories,
      stats: { totalActiveProducts: Number(productStat?.totalActive || 0) }
    });
  } catch (error) {
    next(error);
  }
});

router.put('/training', auth('admin', 'staff'), async (req, res, next) => {
  try {
    const { config, training } = req.body || {};
    const savedTraining = training ? aiChat.saveTraining(training) : aiChat.loadTraining();
    const savedConfig = config ? aiChat.saveConfig(config) : aiChat.getPublicConfig();
    res.json({
      success: true,
      message: 'Đã lưu cấu hình và dữ liệu training AI.',
      config: savedConfig,
      training: savedTraining
    });
  } catch (error) {
    next(error);
  }
});

router.post('/test', auth('admin', 'staff'), async (req, res, next) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập câu hỏi để test.' });
    }
    const result = await aiChat.runRecommendation({
      message,
      history: req.body?.history || [],
      overrideTraining: req.body?.training || null,
      overrideConfig: req.body?.config || null
    });
    res.json({
      success: true,
      engine: result.engine,
      model: result.model,
      fallbackReason: result.fallbackReason || null,
      message: result.message,
      data: result.data
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
