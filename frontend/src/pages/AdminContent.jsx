import { useEffect, useState } from 'react';
import { FileText, ImagePlus, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminDelete, adminGet, adminPost, adminPut } from '../utils/adminApi';

const SECTION_META = [
  { key: 'home', label: 'Trang chủ' },
  { key: 'about', label: 'Giới thiệu' },
  { key: 'purchase_policy', label: 'Chính sách mua hàng' },
  { key: 'shipping_policy', label: 'Chính sách vận chuyển' },
  { key: 'contact', label: 'Thông tin liên hệ' },
  { key: 'announcement', label: 'Nội dung thông báo' }
];

const emptyBanner = { title: '', subtitle: '', image_url: '', link_url: '/shop', sort_order: 0, is_active: true };

export default function AdminContent() {
  const { notify } = useStore();
  const [tab, setTab] = useState('banners');
  const [banners, setBanners] = useState([]);
  const [sections, setSections] = useState({});
  const [bannerForm, setBannerForm] = useState(emptyBanner);
  const [editingBanner, setEditingBanner] = useState(null);

  const load = async () => {
    try {
      const res = await adminGet('/api/admin/content');
      setBanners(res.data?.banners || []);
      const map = {};
      for (const s of res.data?.sections || []) {
        map[s.section_key] = { ...s, metadata: typeof s.metadata === 'string' ? JSON.parse(s.metadata || '{}') : (s.metadata || {}) };
      }
      setSections(map);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được nội dung website', 'error');
    }
  };

  useEffect(() => { load(); }, []);

  const saveBanner = async (e) => {
    e.preventDefault();
    try {
      if (editingBanner) await adminPut(`/api/admin/banners/${editingBanner}`, bannerForm);
      else await adminPost('/api/admin/banners', bannerForm);
      notify(editingBanner ? 'Đã cập nhật banner' : 'Đã thêm banner');
      setEditingBanner(null);
      setBannerForm(emptyBanner);
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi lưu banner', 'error');
    }
  };

  const deleteBanner = async (id) => {
    if (!window.confirm('Xóa banner này?')) return;
    try {
      await adminDelete(`/api/admin/banners/${id}`);
      notify('Đã xóa banner');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không xóa được banner', 'error');
    }
  };

  const saveSection = async (key) => {
    const item = sections[key] || { title: SECTION_META.find((m) => m.key === key)?.label || key, content: '', metadata: {} };
    try {
      await adminPut(`/api/admin/content/${key}`, item);
      notify(`Đã lưu nội dung "${item.title}"`);
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi lưu nội dung', 'error');
    }
  };

  const updateSectionField = (key, field, value) => {
    setSections((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || { section_key: key, title: key, content: '', metadata: {} }), [field]: value }
    }));
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">CMS &amp; HIỂN THỊ</span>
          <h1>Quản lý nội dung website</h1>
          <p>Quản lý banner, trang chủ, giới thiệu, chính sách mua hàng/vận chuyển, liên hệ và thông báo.</p>
        </div>
        <div className="admin-pill-tabs">
          <button type="button" className={tab === 'banners' ? 'active' : ''} onClick={() => setTab('banners')}>Banner ({banners.length})</button>
          <button type="button" className={tab === 'pages' ? 'active' : ''} onClick={() => setTab('pages')}>Trang &amp; Chính sách</button>
        </div>
      </div>

      {tab === 'banners' && (
        <div className="admin-grid-2-sidebar">
          <form className="admin-panel" onSubmit={saveBanner}>
            <h3><ImagePlus size={16} /> {editingBanner ? 'Sửa banner' : 'Thêm banner mới'}</h3>
            <label>Tiêu đề banner *<input required value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} /></label>
            <label>Phụ đề<input value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} /></label>
            <label>URL hình ảnh *<input required value={bannerForm.image_url} onChange={(e) => setBannerForm({ ...bannerForm, image_url: e.target.value })} placeholder="https://..." /></label>
            <label>Đường dẫn khi click<input value={bannerForm.link_url} onChange={(e) => setBannerForm({ ...bannerForm, link_url: e.target.value })} /></label>
            <label>Thứ tự hiển thị<input type="number" value={bannerForm.sort_order} onChange={(e) => setBannerForm({ ...bannerForm, sort_order: e.target.value })} /></label>
            <label className="admin-inline-check"><input type="checkbox" checked={bannerForm.is_active} onChange={(e) => setBannerForm({ ...bannerForm, is_active: e.target.checked })} /> Hiển thị banner</label>
            <div className="admin-modal-actions">
              {editingBanner && <button type="button" onClick={() => { setEditingBanner(null); setBannerForm(emptyBanner); }}>Hủy</button>}
              <button type="submit" className="admin-primary-btn"><Plus size={14} /> {editingBanner ? 'Cập nhật' : 'Thêm banner'}</button>
            </div>
          </form>

          <section className="admin-panel">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Hình ảnh</th><th>Tiêu đề</th><th>Thứ tự</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                <tbody>
                  {banners.map((b) => (
                    <tr key={b.id}>
                      <td><img src={b.image_url} alt={b.title} className="admin-banner-thumb" /></td>
                      <td><strong>{b.title}</strong><br /><small className="admin-muted">{b.subtitle || b.link_url || '—'}</small></td>
                      <td>{b.sort_order}</td>
                      <td><span className={`admin-badge ${b.is_active ? 'ok' : 'danger'}`}>{b.is_active ? 'Hiển thị' : 'Ẩn'}</span></td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" onClick={() => { setEditingBanner(b.id); setBannerForm({ title: b.title, subtitle: b.subtitle || '', image_url: b.image_url, link_url: b.link_url || '', sort_order: b.sort_order || 0, is_active: Boolean(b.is_active) }); }}><Pencil size={14} /></button>
                          <button type="button" onClick={() => deleteBanner(b.id)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'pages' && (
        <div className="admin-grid-2">
          {SECTION_META.map(({ key, label }) => {
            const sec = sections[key] || { title: label, content: '', metadata: {} };
            return (
              <section key={key} className="admin-panel">
                <div className="admin-panel-head">
                  <h3><FileText size={16} /> {label}</h3>
                  <button type="button" className="admin-primary-btn" onClick={() => saveSection(key)}><Save size={14} /> Lưu</button>
                </div>
                <label>Tiêu đề hiển thị<input value={sec.title || ''} onChange={(e) => updateSectionField(key, 'title', e.target.value)} /></label>
                <label>Nội dung<textarea rows={4} value={sec.content || ''} onChange={(e) => updateSectionField(key, 'content', e.target.value)} /></label>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
