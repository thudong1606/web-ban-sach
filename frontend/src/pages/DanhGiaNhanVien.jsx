import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Flag, MessageSquareReply } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { adminGet, adminPost, adminPut, formatDateTime } from '../utils/apiQuanTri';

export default function StaffReviews() {
  const { notify } = useStore();
  const { permissions = [] } = useOutletContext() || {};
  const canReply = permissions.includes('*') || permissions.includes('reviews.reply') || permissions.includes('reviews.moderate');

  const [reviews, setReviews] = useState([]);
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('');

  const load = async () => {
    try {
      const res = await adminGet('/api/staff/reviews');
      setReviews(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được đánh giá', 'error');
    }
  };

  useEffect(() => { load(); }, []);

  const sendReport = async (e) => {
    e.preventDefault();
    try {
      await adminPost(`/api/staff/reviews/${reportTarget.id}/report`, { report_reason: reportReason });
      notify('Đã tiếp nhận báo cáo đánh giá để Admin xử lý');
      setReportTarget(null);
      setReportReason('');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi gửi báo cáo', 'error');
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    try {
      await adminPut(`/api/staff/reviews/${replyTarget.id}/reply`, { admin_reply: replyText });
      notify('Đã gửi phản hồi đánh giá');
      setReplyTarget(null);
      setReplyText('');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi gửi phản hồi', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">ĐÁNH GIÁ SẢN PHẨM</span>
          <h1>Quản lý đánh giá (Staff)</h1>
          <p>Xem đánh giá, tiếp nhận báo cáo vi phạm cho Admin và phản hồi khách hàng theo quyền (không xóa/sửa đánh giá).</p>
        </div>
      </div>

      <section className="admin-panel">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Khách hàng</th><th>Sản phẩm</th><th>Sao</th><th>Nội dung &amp; Phản hồi</th><th>Báo cáo</th><th>Thao tác</th></tr></thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.user_name}</strong><br /><small className="admin-muted">{formatDateTime(r.created_at)}</small></td>
                  <td>{r.product_name}</td>
                  <td>{'★'.repeat(r.rating)}</td>
                  <td><p style={{ margin: 0 }}>{r.comment || '—'}</p>{r.admin_reply && <small className="admin-reply-note">Phản hồi: {r.admin_reply}</small>}</td>
                  <td>{r.is_reported ? <span className="admin-badge danger">{r.report_reason || 'Đã báo cáo'}</span> : '—'}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button type="button" title="Tiếp nhận báo cáo vi phạm" onClick={() => { setReportTarget(r); setReportReason(''); }}><Flag size={14} /> Báo cáo</button>
                      {canReply && <button type="button" title="Phản hồi đánh giá" onClick={() => { setReplyTarget(r); setReplyText(r.admin_reply || ''); }}><MessageSquareReply size={14} /> Phản hồi</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {reportTarget && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal" onSubmit={sendReport}>
            <h3>Báo cáo đánh giá vi phạm</h3>
            <p className="admin-muted">"{reportTarget.comment}"</p>
            <label>Lý do báo cáo *<textarea rows={3} required value={reportReason} onChange={(e) => setReportReason(e.target.value)} /></label>
            <div className="admin-modal-actions">
              <button type="button" onClick={() => setReportTarget(null)}>Hủy</button>
              <button type="submit" className="admin-danger-btn">Gửi báo cáo lên Admin</button>
            </div>
          </form>
        </div>
      )}

      {replyTarget && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal" onSubmit={sendReply}>
            <h3>Phản hồi đánh giá của {replyTarget.user_name}</h3>
            <label>Nội dung phản hồi *<textarea rows={4} required value={replyText} onChange={(e) => setReplyText(e.target.value)} /></label>
            <div className="admin-modal-actions">
              <button type="button" onClick={() => setReplyTarget(null)}>Hủy</button>
              <button type="submit" className="admin-primary-btn">Lưu phản hồi</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
