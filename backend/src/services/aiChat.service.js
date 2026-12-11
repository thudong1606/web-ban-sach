const fs = require('fs');
const path = require('path');
const db = require('../config/ket_noi_co_so_du_lieu');

const trainingPath = path.join(__dirname, '..', 'data', 'chat-training.json');
const configPath = path.join(__dirname, '..', 'data', 'chat-config.json');

const DEFAULT_TRAINING = {
  systemPrompt:
    'Bạn là Pinkly AI, trợ lý tư vấn sách thân thiện của nhà sách Pinkly Book Store. Trả lời bằng tiếng Việt tự nhiên, ngắn gọn và chỉ gợi ý sách có trong danh mục cung cấp.',
  storeKnowledge:
    '- Miễn phí vận chuyển cho đơn từ 500.000đ.\n- Đổi trả trong vòng 7 ngày nếu sách lỗi in ấn.',
  intents: [],
  fallbacks: {
    no_result: 'Hiện chưa tìm thấy sản phẩm phù hợp.',
    missing_message: 'Bạn muốn tìm loại sách nào?'
  }
};

const DEFAULT_CONFIG = {
  apiKey: '',
  model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  temperature: 0.4,
  maxRecommendations: 4
};

function loadTraining() {
  try {
    const raw = JSON.parse(fs.readFileSync(trainingPath, 'utf8'));
    return {
      ...DEFAULT_TRAINING,
      ...raw,
      intents: Array.isArray(raw.intents) ? raw.intents : [],
      fallbacks: { ...DEFAULT_TRAINING.fallbacks, ...(raw.fallbacks || {}) }
    };
  } catch {
    return DEFAULT_TRAINING;
  }
}

function saveTraining(training) {
  const normalized = {
    systemPrompt: String(training.systemPrompt || DEFAULT_TRAINING.systemPrompt).trim(),
    storeKnowledge: String(training.storeKnowledge || '').trim(),
    intents: (Array.isArray(training.intents) ? training.intents : [])
      .filter((item) => item && String(item.name || '').trim())
      .map((item) => ({
        name: String(item.name).trim(),
        examples: Array.isArray(item.examples)
          ? item.examples.map((ex) => String(ex).trim()).filter(Boolean)
          : String(item.examples || '')
              .split('\n')
              .map((ex) => ex.trim())
              .filter(Boolean),
        category: item.category ? String(item.category).trim() : null,
        featured: Boolean(item.featured),
        newest: Boolean(item.newest),
        response: String(item.response || '').trim()
      })),
    fallbacks: {
      no_result: String(
        training.fallbacks?.no_result || DEFAULT_TRAINING.fallbacks.no_result
      ).trim(),
      missing_message: String(
        training.fallbacks?.missing_message || DEFAULT_TRAINING.fallbacks.missing_message
      ).trim()
    }
  };
  fs.writeFileSync(trainingPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  return normalized;
}

function loadConfig() {
  let fileConfig = {};
  try {
    if (fs.existsSync(configPath)) {
      fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
  } catch {
    fileConfig = {};
  }
  const envKey = String(process.env.GEMINI_API_KEY || '').trim();
  const fileKey = String(fileConfig.apiKey || '').trim();
  return {
    apiKey: envKey || fileKey,
    apiKeySource: envKey ? 'env' : fileKey ? 'ui' : 'none',
    model: String(fileConfig.model || process.env.GEMINI_MODEL || DEFAULT_CONFIG.model),
    temperature:
      fileConfig.temperature === undefined ? DEFAULT_CONFIG.temperature : Number(fileConfig.temperature),
    maxRecommendations: Number(fileConfig.maxRecommendations || DEFAULT_CONFIG.maxRecommendations)
  };
}

function saveConfig({ apiKey, clearApiKey, model, temperature, maxRecommendations }) {
  let current = {};
  try {
    if (fs.existsSync(configPath)) {
      current = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
  } catch {
    current = {};
  }

  const next = {
    apiKey: clearApiKey
      ? ''
      : apiKey && String(apiKey).trim()
        ? String(apiKey).trim()
        : String(current.apiKey || ''),
    model: String(model || current.model || DEFAULT_CONFIG.model).trim(),
    temperature: Math.min(1, Math.max(0, Number(temperature ?? current.temperature ?? 0.4))),
    maxRecommendations: Math.min(
      8,
      Math.max(1, Number(maxRecommendations ?? current.maxRecommendations ?? 4))
    )
  };

  fs.writeFileSync(configPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return getPublicConfig();
}

function maskKey(key) {
  if (!key) return '';
  if (key.length <= 8) return '****';
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

function getPublicConfig() {
  const cfg = loadConfig();
  return {
    hasApiKey: Boolean(cfg.apiKey),
    apiKeySource: cfg.apiKeySource,
    apiKeyMasked: maskKey(cfg.apiKey),
    model: cfg.model,
    temperature: cfg.temperature,
    maxRecommendations: cfg.maxRecommendations
  };
}

async function fetchCatalogForAI() {
  const [rows] = await db.execute(
    `SELECT p.id, p.name, p.slug, p.brand, p.description, p.price, p.original_price,
      p.stock, p.sold_count, p.is_featured, p.is_new,
      c.name category_name, c.slug category_slug,
      (SELECT image_url FROM product_images pi WHERE pi.product_id=p.id ORDER BY is_primary DESC, sort_order LIMIT 1) image
     FROM products p
     LEFT JOIN categories c ON c.id=p.category_id
     WHERE p.is_active=TRUE
     ORDER BY p.sold_count DESC, p.id DESC
     LIMIT 80`
  );
  return rows.map((row) => ({
    ...row,
    price: Number(row.price),
    original_price: row.original_price == null ? null : Number(row.original_price),
    stock: Number(row.stock),
    sold_count: Number(row.sold_count || 0),
    is_featured: Boolean(row.is_featured),
    is_new: Boolean(row.is_new)
  }));
}

async function recommendWithGemini({ message, history = [], training, config }) {
  const catalog = await fetchCatalogForAI();
  const compactCatalog = catalog.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category_name || 'Khác',
    brand: p.brand || '',
    price: p.price,
    original_price: p.original_price,
    stock: p.stock,
    sold_count: p.sold_count,
    is_featured: p.is_featured,
    is_new: p.is_new,
    summary: String(p.description || '').slice(0, 140)
  }));

  const intentHints = (training.intents || [])
    .slice(0, 15)
    .map(
      (it) =>
        `- Chủ đề "${it.name}" (mẫu hỏi: ${(it.examples || []).slice(0, 3).join(', ')}) => ${it.response}`
    )
    .join('\n');

  const systemText = [
    training.systemPrompt,
    training.storeKnowledge ? `Kiến thức & chính sách cửa hàng:\n${training.storeKnowledge}` : '',
    intentHints ? `Gợi ý phản hồi theo kịch bản đã huấn luyện:\n${intentHints}` : '',
    `Danh mục sách hiện có trong database (CHỈ chọn productIds nằm trong danh sách id này, tối đa ${config.maxRecommendations} sách; nếu khách chỉ chào hỏi hoặc hỏi chính sách không cần gợi ý sách thì trả productIds: []):\n${JSON.stringify(compactCatalog)}`
  ]
    .filter(Boolean)
    .join('\n\n');

  const contents = (Array.isArray(history) ? history : [])
    .slice(-6)
    .filter((item) => item && item.text)
    .map((item) => ({
      role: item.role === 'user' ? 'user' : 'model',
      parts: [{ text: String(item.text).slice(0, 500) }]
    }));

  contents.push({
    role: 'user',
    parts: [{ text: String(message).slice(0, 800) }]
  });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.model
  )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemText }] },
      contents,
      generationConfig: {
        temperature: config.temperature,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            reply: { type: 'STRING' },
            productIds: {
              type: 'ARRAY',
              items: { type: 'INTEGER' }
            }
          },
          required: ['reply', 'productIds']
        }
      }
    })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = payload?.error?.message || `HTTP ${response.status}`;
    throw new Error(errMsg);
  }

  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Gemini không trả về nội dung hợp lệ');

  const parsed = JSON.parse(rawText);
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const products = (Array.isArray(parsed.productIds) ? parsed.productIds : [])
    .map((id) => byId.get(Number(id)))
    .filter(Boolean)
    .slice(0, config.maxRecommendations);

  return {
    engine: 'gemini',
    model: config.model,
    message: String(parsed.reply || training.fallbacks.no_result).trim(),
    data: products
  };
}

function detectLocalIntent(message, training) {
  const text = String(message || '').trim().toLowerCase();
  let matched = null;

  for (const intent of training.intents || []) {
    const hasExample = (intent.examples || []).some((example) => {
      const normalized = example.toLowerCase();
      return text.includes(normalized) || normalized.includes(text);
    });
    if (hasExample) {
      matched = intent;
      break;
    }
  }

  const underMatch = text.match(
    /(?:dưới|tối đa|không quá|tầm|khoảng)\s*([0-9.,]+)\s*(k|nghìn|ngàn|triệu)?/i
  );
  let maxPrice = null;
  if (underMatch) {
    let value = Number(underMatch[1].replace(/,/g, '.'));
    const unit = underMatch[2] || '';
    if (/triệu/i.test(unit)) value *= 1000000;
    else if (/k|nghìn|ngàn/i.test(unit) || value < 1000) value *= 1000;
    if (Number.isFinite(value) && value > 0) maxPrice = value;
  } else if (/(giá rẻ|bình dân|tiết kiệm)/.test(text)) {
    maxPrice = 100000;
  }

  const overMatch = text.match(/(?:trên|từ)\s*([0-9.,]+)\s*(k|nghìn|ngàn|triệu)?/i);
  let minPrice = null;
  if (overMatch) {
    let value = Number(overMatch[1].replace(/,/g, '.'));
    const unit = overMatch[2] || '';
    if (/triệu/i.test(unit)) value *= 1000000;
    else if (/k|nghìn|ngàn/i.test(unit) || value < 1000) value *= 1000;
    if (Number.isFinite(value) && value > 0) minPrice = value;
  }

  const directCategoryMap = {
    'kinh doanh': 'kinh-doanh',
    'kinh tế': 'kinh-doanh',
    'khởi nghiệp': 'kinh-doanh',
    'làm giàu': 'kinh-doanh',
    'thiếu nhi': 'thieu-nhi',
    'trẻ em': 'thieu-nhi',
    'cho bé': 'thieu-nhi',
    'ngoại ngữ': 'ngoai-ngu',
    'tiếng anh': 'ngoai-ngu',
    english: 'ngoai-ngu',
    'kỹ năng sống': 'ky-nang-song',
    'kỹ năng': 'ky-nang-song',
    'phát triển bản thân': 'ky-nang-song',
    'thói quen': 'ky-nang-song',
    'tâm lý': 'ky-nang-song',
    'tiểu thuyết': 'tieu-thuyet',
    'văn học': 'tieu-thuyet',
    truyện: 'tieu-thuyet'
  };

  let directCategory = null;
  for (const [key, slug] of Object.entries(directCategoryMap)) {
    if (text.includes(key)) {
      directCategory = slug;
      break;
    }
  }

  const stopWords = new Set([
    'tôi', 'mình', 'em', 'anh', 'chị', 'bạn', 'ơi', 'muốn', 'cần', 'tìm', 'kiếm',
    'mua', 'xem', 'đọc', 'gợi', 'ý', 'đề', 'xuất', 'tư', 'vấn', 'giúp', 'cho',
    'với', 'về', 'có', 'không', 'nào', 'nên', 'nhé', 'ạ', 'nha', 'được', 'là',
    'sách', 'cuốn', 'quyển', 'tựa', 'sản', 'phẩm', 'loại', 'chủ', 'đề', 'hay',
    'tốt', 'nhất', 'phổ', 'biến', 'nổi', 'bật', 'bán', 'chạy', 'mới', 'vừa',
    'ra', 'mắt', 'giá', 'rẻ', 'bình', 'dân', 'tiết', 'kiệm', 'dưới', 'trên',
    'từ', 'đến', 'tối', 'đa', 'không', 'quá', 'tầm', 'khoảng', 'một', 'vài',
    'những', 'các', 'ở', 'đây', 'shop', 'pinkly', 'giảm', 'khuyến', 'mãi'
  ]);

  const cleaned = text
    .replace(
      /(?:kinh doanh|kinh tế|khởi nghiệp|làm giàu|thiếu nhi|trẻ em|cho bé|ngoại ngữ|tiếng anh|english|kỹ năng sống|kỹ năng|phát triển bản thân|thói quen|tâm lý|tiểu thuyết|văn học|truyện)/g,
      ' '
    )
    .replace(/\b[0-9.,]+\s*(k|nghìn|ngàn|triệu|đ|vnd)?\b/gi, ' ')
    .replace(/[^a-z0-9à-ỹ\s]/gi, ' ')
    .split(/\s+/)
    .filter((word) => word && !stopWords.has(word));

  const keyword = cleaned.join(' ').trim();
  const category = directCategory || matched?.category || null;
  const featured = Boolean(
    !category && (matched?.featured || /(bán chạy|nổi bật|phổ biến|gợi ý|tốt nhất|hay)/.test(text))
  );
  const newest = Boolean(matched?.newest || /(mới|mới nhất|vừa ra mắt)/.test(text));
  const onSale = /(giảm giá|khuyến mãi|sale|ưu đãi)/.test(text);

  return {
    text,
    category,
    minPrice,
    maxPrice,
    featured,
    newest,
    onSale,
    keyword,
    response: matched?.response || null
  };
}

async function queryLocalProducts({ category, minPrice, maxPrice, featured, newest, onSale, keyword, limit = 4 }) {
  const where = ['p.is_active=TRUE'];
  const params = [];

  if (category) {
    where.push('c.slug=?');
    params.push(category);
  }
  if (featured) where.push('p.is_featured=TRUE');
  if (newest) where.push('p.is_new=TRUE');
  if (onSale) where.push('p.original_price IS NOT NULL AND p.original_price > p.price');
  if (minPrice) {
    where.push('p.price>=?');
    params.push(minPrice);
  }
  if (maxPrice) {
    where.push('p.price<=?');
    params.push(maxPrice);
  }
  if (keyword) {
    where.push('(p.name LIKE ? OR p.brand LIKE ? OR p.description LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }

  let order = 'p.sold_count DESC, p.created_at DESC';
  if (featured) order = 'p.is_featured DESC, p.sold_count DESC';
  if (newest) order = 'p.is_new DESC, p.created_at DESC';
  if (onSale) order = '(p.original_price - p.price) DESC, p.sold_count DESC';

  params.push(Number(limit) || 4);

  const [rows] = await db.execute(
    `SELECT p.id, p.name, p.slug, p.brand, p.price, p.original_price, p.stock, p.sold_count,
      c.name category_name,
      (SELECT image_url FROM product_images pi WHERE pi.product_id=p.id ORDER BY is_primary DESC, sort_order LIMIT 1) image
     FROM products p
     LEFT JOIN categories c ON c.id=p.category_id
     WHERE ${where.join(' AND ')}
     ORDER BY ${order}
     LIMIT ?`,
    params
  );

  return rows.map((row) => ({
    ...row,
    price: Number(row.price),
    original_price: row.original_price == null ? null : Number(row.original_price),
    stock: Number(row.stock),
    sold_count: Number(row.sold_count || 0)
  }));
}

async function recommendLocal({ message, training, maxRecommendations = 4 }) {
  const intent = detectLocalIntent(message, training);
  let rows = await queryLocalProducts({ ...intent, limit: maxRecommendations });
  let reply = intent.response || 'Mình tìm được những cuốn sách phù hợp với nhu cầu của bạn:';

  if (!rows.length && intent.keyword && (intent.category || intent.maxPrice || intent.minPrice)) {
    rows = await queryLocalProducts({ ...intent, keyword: '', limit: maxRecommendations });
  }

  if (!rows.length && (intent.featured || intent.newest || intent.onSale)) {
    rows = await queryLocalProducts({
      ...intent,
      featured: false,
      newest: false,
      onSale: false,
      limit: maxRecommendations
    });
  }

  if (!rows.length && !intent.maxPrice && !intent.minPrice) {
    rows = await queryLocalProducts({ limit: maxRecommendations });
    if (rows.length) {
      reply = 'Chưa có tựa sách khớp chính xác, bạn tham khảo các đầu sách bán chạy tại Pinkly nhé:';
    }
  }

  if (!rows.length) {
    reply = training.fallbacks.no_result;
  }

  return {
    engine: 'local',
    model: 'rule-based',
    message: reply,
    intent: { category: intent.category, minPrice: intent.minPrice, maxPrice: intent.maxPrice },
    data: rows
  };
}

async function runRecommendation({ message, history = [], overrideTraining = null, overrideConfig = null }) {
  const training = overrideTraining ? { ...loadTraining(), ...overrideTraining } : loadTraining();
  const baseConfig = loadConfig();
  const config = overrideConfig
    ? {
        ...baseConfig,
        ...overrideConfig,
        apiKey: overrideConfig.clearApiKey
          ? ''
          : overrideConfig.apiKey?.trim() || baseConfig.apiKey
      }
    : baseConfig;

  if (config.apiKey) {
    try {
      return await recommendWithGemini({ message, history, training, config });
    } catch (error) {
      const fallback = await recommendLocal({
        message,
        training,
        maxRecommendations: config.maxRecommendations
      });
      return { ...fallback, fallbackReason: error.message };
    }
  }

  return recommendLocal({
    message,
    training,
    maxRecommendations: config.maxRecommendations
  });
}

module.exports = {
  loadTraining,
  saveTraining,
  getPublicConfig,
  saveConfig,
  runRecommendation
};
