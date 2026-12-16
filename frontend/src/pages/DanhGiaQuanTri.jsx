import { useEffect, useState } from 'react';
import { CheckCircle2, EyeOff, Flag, MessageSquareReply, RotateCcw } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { adminGet, adminPut, formatDateTime } from '../utils/apiQuanTri';

const STATUS_LABELS = { pending: 'Chờ duyệt', approved: 'Hiển thị', hidden: 'Đã ẩn' };

export default function AdminReviews() {
  const { notify } = useStore();
  const [reviews, setReviews] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [reportedOnly, setReportedOnly] = useState(false);
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');

  const load = async () => {
    try {
      const res = await adminGet('/api/admin/reviews', { status: statusFilter, reported: reportedOnly ? 'true' : '' });
      setReviews(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được danh sách đánh giá', 'error');
    }
  };

  useEffect(() => { load(); }, [statusFilter, reportedOnly]);

  const moderate = async (id, payload) => {
    try {
      await adminPut(`/api/admin/reviews/${id}/moderate`, payload);
      notify('Đã cập nhật trạng thái đánh giá');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Thao tác thất bại', 'error');
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    try {
      await adminPut(`/api/admin/reviews/${replyTarget.id}/reply`, { admin_reply: replyText });
      notify('Đã gửi phản hồi đánh giá');
      setReplyTarget(null);
      setReplyText('');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không gửi được phản hồi', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">KIỂM DUYỆT NỘI DUNG KHÁCH HÀNG</span>
          <h1>Quản lý đánh giá</h1>
          <p>Kiểm duyệt đánh giá, ẩn/khôi phục đánh giá vi phạm, xử lý báo cáo và phản hồi khách hàng.</p>
        </div>
      </div>

      <section className="admin-panel">
        <div className="admin-toolbar">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đang hiển thị</option>
            <option value="hidden">Đã ẩn</option>
          </select>
          <label className="admin-inline-check">
            <input type="checkbox" checked={reportedOnly} onChange={(e) => setReportedOnly(e.target.checked)} />
            Chỉ xem đánh giá bị báo cáo vi phạm
          </label>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Khách hàng</th><th>Sản phẩm</th><th>Đánh giá</th><th>Nội dung &amp; Phản hồi</th><th>Trạng thái</th><th>Báo cáo</th><th>Thao tác</th></tr></thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.user_name}</strong><br /><small className="admin-muted">{formatDateTime(r.created_at)}</small></td>
                  <td>{r.product_name}<br /><small className="admin-muted">{r.sku}</small></td>
                  <td><strong>{'★'.repeat(r.rating)}</strong> ({r.rating}/5)</td>
                  <td>
                    <p style={{ margin: 0 }}>{r.comment || '—'}</p>
                    {r.admin_reply && <small className="admin-reply-note">Phản hồi Shop: {r.admin_reply}</small>}
                  </td>
                  <td><span className={`admin-badge ${r.status === 'approved' ? 'ok' : r.status === 'hidden' ? 'danger' : 'warn'}`}>{STATUS_LABELS[r.status] || r.status}</span></td>
                  <td>{r.is_reported ? <span className="admin-badge danger"><Flag size={12} /> {r.report_reason || 'Vi phạm'}</span> : '—'}</td>
                  <td>
                    <div className="admin-row-actions">
                      {r.status !== 'approved' && <button type="button" title="Duyệt / Khôi phục" onClick={() => moderate(r.id, { status: 'approved', report_status: 'dismissed' })}><RotateCcw size={14} /> Khôi phục</button>}
                      {r.status !== 'hidden' && <button type="button" title="Ẩn vi phạm" onClick={() => moderate(r.id, { status: 'hidden', report_status: 'resolved' })}><EyeOff size={14} /> Ẩn</button>}
                      {r.is_reported && <button type="button" title="Đánh dấu đã xử lý báo cáo" onClick={() => moderate(r.id, { report_status: 'resolved' })}><CheckCircle2 size={14} /></button>}
                      <button type="button" title="Phản hồi khách hàng" onClick={() => { setReplyTarget(r); setReplyText(r.admin_reply || ''); }}><MessageSquareReply size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && <tr><td colSpan={7} className="admin-muted">Không có đánh giá nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {replyTarget && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal" onSubmit={sendReply}>
            <h3>Phản hồi đánh giá của {replyTarget.user_name}</h3>
            <p className="admin-muted">"{replyTarget.comment}"</p>
            <label>Nội dung phản hồi
              <textarea rows={4} required value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Cảm ơn bạn đã ủng hộ Pinkly Book Store..." />
            </label>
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
