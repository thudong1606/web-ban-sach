import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';

export function About() {
  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Giới thiệu</span>
          </div>
          <h1>Về ThuDong Bookstore</h1>
        </div>
      </div>

      <div className="container about-wrap">
        <img
          className="about-hero-img"
          src="https://images.unsplash.com/photo-1526243741027-444d633d7365?auto=format&fit=crop&w=1400&q=85"
          alt="ThuDong Bookstore"
        />
        <h2
          style={{
            fontFamily: 'DM Serif Display,serif',
            color: 'var(--navy-dark)',
            fontSize: 36,
            marginTop: 28,
            marginBottom: 12
          }}
        >
          Một không gian dành cho sự tò mò
        </h2>
        <p style={{ lineHeight: 1.9, color: 'var(--muted)', marginBottom: 18 }}>
          ThuDong Bookstore là nhà sách trực tuyến được xây dựng để giúp bạn dễ dàng tìm thấy những cuốn sách
          phù hợp. Chúng tôi tuyển chọn nghiêm túc từ văn học, kỹ năng, kinh tế, tâm lý đến sách
          thiếu nhi – với dịch vụ nhanh chóng và trải nghiệm mua sắm tinh tế.
        </p>

        <div className="about-stats">
          <div className="about-stat">
            <strong>2.500+</strong>
            <span>Tựa sách chọn lọc</span>
          </div>
          <div className="about-stat">
            <strong>15.000+</strong>
            <span>Độc giả tin yêu</span>
          </div>
          <div className="about-stat">
            <strong>99%</strong>
            <span>Đơn hàng hài lòng</span>
          </div>
        </div>

        <Link className="btn btn-primary" to="/shop">
          Khám phá cửa hàng
        </Link>
      </div>
    </>
  );
}

export function Contact() {
  const { notify } = useStore();
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (event) => {
    event.preventDefault();
    notify('Cảm ơn bạn! ThuDong Bookstore đã nhận được thông điệp.');
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Liên hệ</span>
          </div>
          <h1>Liên hệ với chúng tôi</h1>
        </div>
      </div>

      <div className="container contact-grid">
        <div className="contact-info-card">
          <span className="eyebrow">Hỗ trợ độc giả</span>
          <h2>Kết nối cùng ThuDong Bookstore</h2>
          <p style={{ color: 'var(--muted)', lineHeight: 1.7 }}>
            Bạn cần tìm đầu sách hiếm, đặt số lượng lớn hoặc góp ý dịch vụ? Hãy nhắn cho tụi mình
            nhé!
          </p>

          <div className="contact-info-item">
            <div className="benefit-icon">
              <MapPin size={18} />
            </div>
            <div>
              <strong>Địa chỉ cửa hàng</strong>
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                Hạ Bằng, Hà Nội
              </div>
            </div>
          </div>

          <div className="contact-info-item">
            <div className="benefit-icon">
              <Phone size={18} />
            </div>
            <div>
              <strong>Hotline</strong>
              <div style={{ color: 'var(--muted)', fontSize: 13 }}><a href="tel:0877885659">0877885659</a></div>
            </div>
          </div>

          <div className="contact-info-item">
            <div className="benefit-icon">
              <Mail size={18} />
            </div>
            <div>
              <strong>Email</strong>
              <div style={{ color: 'var(--muted)', fontSize: 13 }}><a href="mailto:linhanhoang6@gmail.com">linhanhoang6@gmail.com</a></div>
            </div>
          </div>

          <div className="contact-info-item">
            <div className="benefit-icon">
              <Clock size={18} />
            </div>
            <div>
              <strong>Giờ mở cửa</strong>
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>08:30 – 21:30 hằng ngày</div>
            </div>
          </div>
        </div>

        <form className="auth-card" style={{ width: '100%' }} onSubmit={handleSubmit}>
          <h2
            style={{
              fontFamily: 'DM Serif Display,serif',
              color: 'var(--navy-dark)',
              marginTop: 0,
              fontSize: 32
            }}
          >
            Gửi thông điệp
          </h2>
          <div className="field">
            <label>Họ tên</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Nhập họ tên của bạn"
              required
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@gmail.com"
              required
            />
          </div>
          <div className="field">
            <label>Nội dung</label>
            <textarea
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Bạn cần ThuDong Bookstore hỗ trợ điều gì?"
              required
            />
          </div>
          <button className="btn btn-primary" type="submit">
            Gửi liên hệ
          </button>
        </form>
      </div>
    </>
  );
}
