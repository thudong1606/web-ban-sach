import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Sparkles, Send, X, Plus, RotateCcw, BookOpen } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { fallbackProducts } from '../data';
import { formatPrice } from './ProductCard';

const FALLBACK_IMAGE = fallbackProducts[0].image;

const QUICK_PROMPTS = [
  'Gợi ý sách hay',
  'Sách mới nhất',
  'Sách kinh doanh',
  'Sách dưới 100k',
  'Sách thiếu nhi'
];

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'ai',
  text: 'Xin chào, mình là Thu Dong AI, trợ lý gợi ý sách thông minh. Bạn muốn tìm cuốn sách theo chủ đề, tên sách hay khoảng giá nào?',
};

function localRecommend(text) {
  const q = text.toLowerCase();
  const under = q.match(/(?:dưới|tối đa)\s*([0-9.,]+)\s*(k|nghìn|ngàn)?/i);
  const maxPrice = under ? Number(under[1].replace(/,/g, '.')) * (under[2] || Number(under[1]) < 1000 ? 1000 : 1) : null;
  let rows = [...fallbackProducts];
  if (maxPrice) rows = rows.filter((p) => p.price <= maxPrice);
  const catKeywords = ['kinh tế', 'kinh doanh', 'kỹ năng', 'thiếu nhi', 'tâm lý', 'văn học', 'tiểu thuyết'];
  const matchedCat = catKeywords.find((k) => q.includes(k));
  if (matchedCat) {
    const byCat = rows.filter((p) =>
      `${p.name} ${p.category_name || ''}`.toLowerCase().includes(matchedCat)
    );
    if (byCat.length) rows = byCat;
  }
  return {
    message: 'Bạn có thể tham khảo cuốn sách này nè :',
    data: rows.slice(0, 4)
  };
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const listRef = useRef(null);
  const { addToCart } = useStore();

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const sendMessage = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text };
    const history = messages
      .filter((item) => item.id !== 'welcome')
      .slice(-6)
      .map((item) => ({ role: item.role, text: item.text }));
    setMessages((prev) => [...prev, userMsg]);
    if (!rawText) setInput('');
    setLoading(true);

    try {
      const response = await axios.post('/api/chat/recommend', { message: text, history });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'ai',
          text: response.data?.message || 'Ồ, bạn thửu tham khảo cuốn sách này xem:',
          products: response.data?.data || []
        }
      ]);
    } catch {
      const fallback = localRecommend(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'ai',
          text: fallback.message,
          products: fallback.data
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  const resetChat = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <div className="chat-widget-root">
      {open && (
        <section className="chat-window" aria-label="ChatBox AI gợi ý sách">
          <header className="chat-header">
            <div className="chat-header-info">
              <div className="chat-ai-avatar">
                <Sparkles size={18} />
              </div>
              <div>
                <strong>Thu Dong AI</strong>
                <span>Gợi ý sách thông minh</span>
              </div>
            </div>
            <div className="chat-header-actions">
              <button
                type="button"
                className="chat-icon-btn"
                title="Làm mới cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
                onClick={resetChat}
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="chat-icon-btn"
                title="Đóng chat"
                aria-label="Đóng chat"
                onClick={() => setOpen(false)}
              >
                <X size={17} />
              </button>
            </div>
          </header>

          <div className="chat-messages" ref={listRef}>
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-msg ${msg.role}`}>
                <div className="chat-bubble">{msg.text}</div>
                {msg.products?.length > 0 && (
                  <div className="chat-products">
                    {msg.products.map((book) => (
                      <div className="chat-product-card" key={book.id}>
                        <Link
                          to={`/product/${book.slug}`}
                          className="chat-product-thumb"
                          onClick={() => setOpen(false)}
                        >
                          <img
                            src={book.image || book.image_url || FALLBACK_IMAGE}
                            alt={book.name}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_IMAGE;
                            }}
                          />
                        </Link>
                        <div className="chat-product-meta">
                          <Link
                            to={`/product/${book.slug}`}
                            className="chat-product-title"
                            onClick={() => setOpen(false)}
                          >
                            {book.name}
                          </Link>
                          <small>{book.category_name || book.brand || 'Sách hay'}</small>
                          <div className="chat-product-price">
                            <strong>{formatPrice(book.price)}</strong>
                            {book.original_price > book.price && (
                              <del>{formatPrice(book.original_price)}</del>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="chat-add-btn"
                          title="Thêm vào giỏ"
                          aria-label={`Thêm ${book.name} vào giỏ`}
                          disabled={book.stock !== undefined && Number(book.stock) <= 0}
                          onClick={() => addToCart(book)}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="chat-msg ai">
                <div className="chat-bubble chat-typing">
                  <BookOpen size={14} /> Đang tìm sách phù hợp cho bạn...
                </div>
              </div>
            )}
          </div>

          <div className="chat-suggestions">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="chat-chip"
                onClick={() => sendMessage(prompt)}
                disabled={loading}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form className="chat-input-bar" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder=" "
              aria-label="Nhập câu hỏi gợi ý sách"
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Gửi">
              <Send size={16} />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`chat-fab ${open ? 'active' : ''}`}
        aria-label={open ? 'Đóng trợ lý AI' : 'Mở trợ lý AI gợi ý sách'}
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? <X size={21} /> : <Sparkles size={20} />}
        <span>{open ? 'Đóng AI' : 'AI Gợi ý sách'}</span>
      </button>
    </div>
  );
}
