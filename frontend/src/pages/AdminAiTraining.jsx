import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, Navigate } from 'react-router-dom';
import {
  Sparkles,
  Save,
  Plus,
  Trash2,
  Send,
  KeyRound,
  BookOpen,
  Bot,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../components/ProductCard';

const GEMINI_MODELS = [
  { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Nhanh, khuyên dùng)' },
  { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Suy luận sâu)' },
  { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' }
];

const emptyIntent = () => ({
  name: '',
  examplesText: '',
  category: '',
  featured: false,
  newest: false,
  response: ''
});

export default function AdminAiTraining() {
  const { user, notify } = useStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const [configState, setConfigState] = useState({
    hasApiKey: false,
    apiKeySource: 'none',
    apiKeyMasked: '',
    model: 'gemini-2.5-flash',
    temperature: 0.4,
    maxRecommendations: 4
  });
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [clearApiKey, setClearApiKey] = useState(false);

  const [systemPrompt, setSystemPrompt] = useState('');
  const [storeKnowledge, setStoreKnowledge] = useState('');
  const [intents, setIntents] = useState([]);
  const [fallbacks, setFallbacks] = useState({ no_result: '', missing_message: '' });
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({ totalActiveProducts: 0 });

  const [testQuery, setTestQuery] = useState('Gợi ý sách kỹ năng sống dưới 150k');
  const [testResult, setTestResult] = useState(null);

  if (!user || !['admin', 'staff'].includes(user.role)) return <Navigate to="/" />;

  const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };

  const load = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/chat/training', { headers });
      const { config, training, categories: cats, stats: st } = response.data;
      setConfigState(config);
      setSystemPrompt(training.systemPrompt || '');
      setStoreKnowledge(training.storeKnowledge || '');
      setIntents(
        (training.intents || []).map((item) => ({
          name: item.name || '',
          examplesText: (item.examples || []).join('\n'),
          category: item.category || '',
          featured: Boolean(item.featured),
          newest: Boolean(item.newest),
          response: item.response || ''
        }))
      );
      setFallbacks(training.fallbacks || { no_result: '', missing_message: '' });
      setCategories(cats || []);
      setStats(st || { totalActiveProducts: 0 });
    } catch (error) {
      notify(error.response?.data?.message || 'Không thể tải dữ liệu training AI', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const buildDraftPayload = () => ({
    config: {
      apiKey: apiKeyInput.trim(),
      clearApiKey,
      model: configState.model,
      temperature: Number(configState.temperature),
      maxRecommendations: Number(configState.maxRecommendations)
    },
    training: {
      systemPrompt,
      storeKnowledge,
      intents: intents.map((item) => ({
        name: item.name.trim(),
        examples: item.examplesText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        category: item.category || null,
        featured: Boolean(item.featured),
        newest: Boolean(item.newest),
        response: item.response.trim()
      })),
      fallbacks
    }
  });

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await axios.put('/api/chat/training', buildDraftPayload(), { headers });
      setConfigState(response.data.config);
      setApiKeyInput('');
      setClearApiKey(false);
      notify('Đã lưu cấu hình & dữ liệu training AI');
    } catch (error) {
      notify(error.response?.data?.message || 'Không thể lưu dữ liệu training', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (event) => {
    event.preventDefault();
    if (!testQuery.trim()) return;
    setTesting(true);
    try {
      const response = await axios.post(
        '/api/chat/test',
        { message: testQuery.trim(), ...buildDraftPayload() },
        { headers }
      );
      setTestResult(response.data);
    } catch (error) {
      notify(error.response?.data?.message || 'Không thể test AI', 'error');
    } finally {
      setTesting(false);
    }
  };

  const updateIntent = (index, field, value) => {
    setIntents((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const removeIntent = (index) => {
    setIntents((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <Link to="/admin/products">Quản trị</Link>
            <span>/</span>
            <span>Training AI</span>
          </div>
          <h1>Huấn luyện & Kết nối AI</h1>
        </div>
      </div>

      <div className="container ai-training-layout">
        <form className="ai-training-main" onSubmit={handleSave}>
          <div className={`ai-status-banner ${configState.hasApiKey ? 'connected' : 'fallback'}`}>
            <div>
              <div className="ai-status-title">
                {configState.hasApiKey ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                <strong>
                  {configState.hasApiKey
                    ? `Đang kết nối Gemini AI (${configState.model})`
                    : 'Chế độ Local Fallback (Chưa cấu hình Gemini API Key)'}
                </strong>
              </div>
              <p>
                {configState.hasApiKey
                  ? `AI tự động đọc ${stats.totalActiveProducts} đầu sách đang bán từ MySQL để tư vấn tự nhiên.`
                  : 'Nhập Gemini API Key bên dưới để bật LLM trả lời thông minh kết hợp dữ liệu sách từ MySQL.'}
              </p>
            </div>
            <Link to="/admin/products" className="btn btn-outline btn-sm">
              <BookOpen size={15} /> Quản lý sách
            </Link>
          </div>

          <section className="ai-card">
            <div className="ai-card-head">
              <h3>
                <KeyRound size={17} /> Kết nối Gemini API
              </h3>
              {configState.hasApiKey && (
                <span className="ai-key-badge">
                  Key: {configState.apiKeyMasked} ({configState.apiKeySource === 'env' ? '.env' : 'UI'})
                </span>
              )}
            </div>

            <div className="admin-compact-grid three">
              <div className="field">
                <label>Gemini API Key</label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => {
                    setApiKeyInput(e.target.value);
                    setClearApiKey(false);
                  }}
                  placeholder={
                    configState.hasApiKey
                      ? 'Để trống nếu giữ nguyên key hiện tại'
                      : 'Dán API Key từ Google AI Studio...'
                  }
                />
              </div>

              <div className="field">
                <label>Mô hình Gemini</label>
                <select
                  value={configState.model}
                  onChange={(e) => setConfigState({ ...configState, model: e.target.value })}
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Số sách gợi ý tối đa</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={configState.maxRecommendations}
                  onChange={(e) =>
                    setConfigState({ ...configState, maxRecommendations: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="ai-inline-row">
              <label className="ai-range-label">
                Độ sáng tạo (Temperature): <strong>{configState.temperature}</strong>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={configState.temperature}
                  onChange={(e) =>
                    setConfigState({ ...configState, temperature: Number(e.target.value) })
                  }
                />
              </label>

              {configState.apiKeySource === 'ui' && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setApiKeyInput('');
                    setClearApiKey(true);
                    notify('Nhấn "Lưu Training AI" để xác nhận gỡ API key');
                  }}
                >
                  {clearApiKey ? 'Sẽ gỡ key khi lưu' : 'Gỡ API Key'}
                </button>
              )}
            </div>
          </section>

          <section className="ai-card">
            <div className="ai-card-head">
              <h3>
                <Sparkles size={17} /> Kiến thức & Hướng dẫn cho AI (Prompt Training)
              </h3>
            </div>

            <div className="field">
              <label>Vai trò & Phong cách trả lời (System Prompt)</label>
              <textarea
                rows={3}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Mô tả tính cách, cách xưng hô và nguyên tắc gợi ý sản phẩm của AI..."
              />
            </div>

            <div className="field">
              <label>Kiến thức cửa hàng, chính sách & ghi chú bán hàng</label>
              <textarea
                rows={4}
                value={storeKnowledge}
                onChange={(e) => setStoreKnowledge(e.target.value)}
                placeholder="VD: Miễn phí ship từ 500k, ưu tiên gợi ý sách giảm giá, combo quà tặng..."
              />
            </div>
          </section>

          <section className="ai-card">
            <div className="ai-card-head">
              <h3>
                <Bot size={17} /> Kịch bản gợi ý & Câu hỏi mẫu ({intents.length})
              </h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setIntents((prev) => [...prev, emptyIntent()])}
              >
                <Plus size={15} /> Thêm kịch bản
              </button>
            </div>

            <div className="ai-intent-list">
              {intents.map((item, idx) => (
                <div className="ai-intent-item" key={idx}>
                  <div className="ai-intent-top">
                    <input
                      value={item.name}
                      onChange={(e) => updateIntent(idx, 'name', e.target.value)}
                      placeholder="Tên kịch bản (vd: sach_tam_ly)"
                    />
                    <select
                      value={item.category}
                      onChange={(e) => updateIntent(idx, 'category', e.target.value)}
                    >
                      <option value="">Tất cả danh mục</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.slug}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="ai-remove-intent"
                      aria-label="Xóa kịch bản"
                      onClick={() => removeIntent(idx)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="admin-form-grid">
                    <div className="field">
                      <label>Câu hỏi mẫu (mỗi dòng 1 câu)</label>
                      <textarea
                        rows={2}
                        value={item.examplesText}
                        onChange={(e) => updateIntent(idx, 'examplesText', e.target.value)}
                        placeholder={'sách tâm lý\nsách chữa lành'}
                      />
                    </div>
                    <div className="field">
                      <label>Câu trả lời gợi ý</label>
                      <textarea
                        rows={2}
                        value={item.response}
                        onChange={(e) => updateIntent(idx, 'response', e.target.value)}
                        placeholder="Mình gợi ý những cuốn sách phù hợp với bạn:"
                      />
                    </div>
                  </div>

                  <div className="admin-check-grid inline" style={{ marginBottom: 0 }}>
                    <label>
                      <input
                        type="checkbox"
                        checked={item.featured}
                        onChange={(e) => updateIntent(idx, 'featured', e.target.checked)}
                      />{' '}
                      Ưu tiên sách nổi bật
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={item.newest}
                        onChange={(e) => updateIntent(idx, 'newest', e.target.checked)}
                      />{' '}
                      Ưu tiên sách mới
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-form-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label>Phản hồi khi không tìm thấy sách</label>
                <input
                  value={fallbacks.no_result}
                  onChange={(e) => setFallbacks({ ...fallbacks, no_result: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Phản hồi khi thiếu nội dung</label>
                <input
                  value={fallbacks.missing_message}
                  onChange={(e) =>
                    setFallbacks({ ...fallbacks, missing_message: e.target.value })
                  }
                />
              </div>
            </div>
          </section>

          <div className="ai-save-bar">
            <button className="btn btn-primary" disabled={loading || saving}>
              <Save size={17} /> {saving ? 'Đang lưu...' : 'Lưu Training AI'}
            </button>
          </div>
        </form>

        <aside className="ai-test-panel">
          <div className="ai-card sticky-test">
            <div className="ai-card-head">
              <h3>
                <Sparkles size={17} /> Test AI trực tiếp
              </h3>
            </div>
            <p className="ai-test-hint">
              Kiểm tra thử với nội dung bạn vừa chỉnh sửa (chưa cần bấm Lưu).
            </p>

            <form onSubmit={handleTest} className="ai-test-form">
              <input
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
                placeholder="Nhập câu hỏi khách hàng..."
              />
              <button className="btn btn-primary btn-sm" disabled={testing}>
                <Send size={15} /> {testing ? 'Đang thử...' : 'Chạy thử'}
              </button>
            </form>

            <div className="chat-suggestions" style={{ padding: '10px 0 4px', border: 0 }}>
              {['Gợi ý sách hay', 'Sách kinh doanh dưới 150k', 'Phí ship bao nhiêu?'].map((q) => (
                <button
                  key={q}
                  type="button"
                  className="chat-chip"
                  onClick={() => setTestQuery(q)}
                >
                  {q}
                </button>
              ))}
            </div>

            {testResult && (
              <div className="ai-test-output">
                <div className="ai-test-meta">
                  <span className={`ai-engine-pill ${testResult.engine}`}>
                    {testResult.engine === 'gemini'
                      ? `Gemini (${testResult.model})`
                      : 'Local Fallback'}
                  </span>
                  {testResult.fallbackReason && (
                    <small className="ai-fallback-note">Lỗi Gemini: {testResult.fallbackReason}</small>
                  )}
                </div>
                <div className="chat-bubble" style={{ marginBottom: 10 }}>
                  {testResult.message}
                </div>
                {testResult.data?.length > 0 && (
                  <div className="chat-products">
                    {testResult.data.map((book) => (
                      <div className="chat-product-card" key={book.id}>
                        <div className="chat-product-thumb">
                          <img
                            src={
                              book.image ||
                              'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=200'
                            }
                            alt={book.name}
                          />
                        </div>
                        <div className="chat-product-meta">
                          <Link to={`/product/${book.slug}`} className="chat-product-title">
                            {book.name}
                          </Link>
                          <small>{book.category_name || book.brand}</small>
                          <div className="chat-product-price">
                            <strong>{formatPrice(book.price)}</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
