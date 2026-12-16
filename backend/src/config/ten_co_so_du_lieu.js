const names = {
  // Bảng hiện có trong database/schema.sql
  users: 'nguoi_dung', categories: 'danh_muc', products: 'san_pham',
  product_images: 'hinh_anh_san_pham', carts: 'gio_hang', cart_items: 'chi_tiet_gio_hang',
  coupons: 'ma_giam_gia', orders: 'don_hang', order_items: 'chi_tiet_don_hang',
  order_status_history: 'lich_su_trang_thai_don', payments: 'thanh_toan',
  reviews: 'danh_gia', addresses: 'dia_chi', user_permissions: 'phan_quyen_nguoi_dung',
  login_logs: 'nhat_ky_dang_nhap',

  // Các cột và bí danh API
  id: 'ma', name: 'ten', email: 'email', password_hash: 'mat_khau_ma_hoa',
  phone: 'so_dien_thoai', address: 'dia_chi', role: 'vai_tro', is_active: 'dang_hoat_dong',
  created_at: 'thoi_gian_tao', updated_at: 'thoi_gian_cap_nhat', user_id: 'ma_nguoi_dung',
  category_id: 'ma_danh_muc', product_id: 'ma_san_pham', slug: 'duong_dan', sku: 'ma_sku',
  brand: 'thuong_hieu', description: 'mo_ta', price: 'gia_ban', original_price: 'gia_niem_yet',
  promo_price: 'gia_khuyen_mai', stock: 'ton_kho', is_bestseller: 'ban_chay',
  image_url: 'duong_dan_hinh_anh', primary_image: 'hinh_anh_chinh', is_primary: 'anh_chinh',
  parent_id: 'ma_danh_muc_cha', sort_order: 'thu_tu_hien_thi', cart_id: 'ma_gio_hang',
  quantity: 'so_luong', code: 'ma_khuyen_mai', discount_type: 'loai_giam_gia',
  discount_value: 'gia_tri_giam', minimum_order: 'don_hang_toi_thieu', max_discount: 'giam_toi_da',
  usage_limit: 'gioi_han_su_dung', used_count: 'so_lan_da_dung', starts_at: 'bat_dau_luc',
  expires_at: 'ket_thuc_luc', coupon_id: 'ma_khuyen_mai_id', shipping_name: 'ten_nguoi_nhan',
  shipping_phone: 'sdt_nguoi_nhan', shipping_address: 'dia_chi_giao_hang', subtotal: 'tam_tinh',
  discount_amount: 'tien_giam', shipping_fee: 'phi_van_chuyen', total: 'tong_tien',
  status: 'trang_thai', order_id: 'ma_don_hang', product_name: 'ten_san_pham',
  rating: 'diem_danh_gia', comment: 'binh_luan', note: 'ghi_chu', account_status: 'trang_thai_tai_khoan',
  work_status: 'trang_thai_lam_viec', staff_title: 'chuc_danh', must_change_password: 'bat_buoc_doi_mat_khau',
  last_login_at: 'lan_dang_nhap_cuoi', permission_key: 'ma_quyen', ip_address: 'dia_chi_ip',
  user_agent: 'trinh_duyet_nguoi_dung', recipient_name: 'ten_nguoi_nhan', address_line: 'dia_chi_chi_tiet',
  is_default: 'mac_dinh', from_status: 'trang_thai_truoc', to_status: 'trang_thai_sau',
  changed_by: 'nguoi_thay_doi', assigned_staff_id: 'ma_nhan_vien_phu_trach',
  payment_method: 'phuong_thuc_thanh_toan',
  method: 'phuong_thuc', amount: 'so_tien', transaction_ref: 'ma_giao_dich',
  is_reported: 'da_bao_cao', report_reason: 'ly_do_bao_cao', report_status: 'trang_thai_bao_cao',
  moderation_note: 'ghi_chu_kiem_duyet', admin_reply: 'phan_hoi_quan_tri', replied_by: 'nguoi_phan_hoi',
  replied_at: 'thoi_gian_phan_hoi', applicable_category_id: 'ma_danh_muc_ap_dung',
};

const reverseNames = Object.fromEntries(Object.entries(names).map(([english, vietnamese]) => [vietnamese, english]));

function rewriteSql(sql) {
  let output = '';
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === '\\') { j += 2; continue; }
        if (sql[j] === quote) {
          if (sql[j + 1] === quote) { j += 2; continue; }
          break;
        }
        j += 1;
      }
      const inner = sql.slice(i + 1, j);
      output += quote === '`' ? `\`${names[inner] || inner}\`` : `${quote}${inner}${quote}`;
      i = Math.min(j + 1, sql.length);
      continue;
    }
    if (ch === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i);
      if (end < 0) { output += sql.slice(i); break; }
      output += sql.slice(i, end + 1); i = end + 1; continue;
    }
    if (ch === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      if (end < 0) { output += sql.slice(i); break; }
      output += sql.slice(i, end + 2); i = end + 2; continue;
    }
    const match = sql.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (match) {
      output += names[match[0]] || match[0];
      i += match[0].length;
      continue;
    }
    output += ch;
    i += 1;
  }
  return output;
}

function restoreRows(result) {
  if (!Array.isArray(result) || !Array.isArray(result[0])) return result;
  const [rows, fields] = result;
  if (!rows.length || !rows.every((row) => row && typeof row === 'object' && !Array.isArray(row))) return result;
  const restored = rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => {
    if (key === 'Field' && typeof value === 'string') return [key, reverseNames[value] || value];
    return [reverseNames[key] || key, value];
  })));
  return [restored, fields];
}

function wrapConnection(connection) {
  return new Proxy(connection, {
    get(target, property) {
      if (property === 'query' || property === 'execute') {
        return async (sql, ...args) => restoreRows(await target[property](rewriteSql(sql), ...args));
      }
      const value = target[property];
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
}

module.exports = { names, reverseNames, rewriteSql, restoreRows, wrapConnection };
