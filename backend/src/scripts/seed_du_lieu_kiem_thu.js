require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'cua_hang_sach',
    charset: 'utf8mb4'
  });
  const batch = Date.now().toString(36);
  const hash = await bcrypt.hash(`Test-${batch}-123!`, 10);
  const created = {};
  const insert = async (table, columns, values) => {
    const marks = columns.map(() => '?').join(',');
    const [result] = await db.execute(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${marks})`, values);
    return result.insertId;
  };

  try {
    await db.beginTransaction();
    const [[staff]] = await db.execute("SELECT ma FROM nguoi_dung WHERE vai_tro='staff' ORDER BY ma LIMIT 1");
    const [[admin]] = await db.execute("SELECT ma FROM nguoi_dung WHERE vai_tro='admin' ORDER BY ma LIMIT 1");
    if (!staff || !admin) throw new Error('Cần có tài khoản admin và staff trước khi tạo dữ liệu liên kết.');

    const users = [];
    for (let i = 1; i <= 15; i++) users.push(await insert('nguoi_dung',
      ['ten','email','mat_khau_ma_hoa','so_dien_thoai','dia_chi','vai_tro','dang_hoat_dong','trang_thai_tai_khoan','trang_thai_lam_viec','chuc_danh'],
      [`Khách kiểm thử ${i}`, `test.${batch}.${i}@example.test`, hash, `0912${String(i).padStart(6,'0')}`, `Địa chỉ kiểm thử ${i}`, 'customer', true, 'active', 'active', null]));
    created.nguoi_dung = users;

    for (let i = 1; i <= 15; i++) await insert('phan_quyen_nguoi_dung', ['ma_nguoi_dung','ma_quyen'], [staff.ma, `test.${batch}.permission.${i}`]);
    created.phan_quyen_nguoi_dung = 15;

    for (let i = 1; i <= 15; i++) await insert('nhat_ky_dang_nhap', ['ma_nguoi_dung','email','dia_chi_ip','trinh_duyet_nguoi_dung','trang_thai','ghi_chu'], [users[i-1], `test.${batch}.${i}@example.test`, `192.0.2.${i}`, 'Database relationship test', i % 2 ? 'success' : 'failed', 'Dữ liệu kiểm thử liên kết']);
    created.nhat_ky_dang_nhap = 15;

    for (let i = 1; i <= 15; i++) await insert('dia_chi', ['ma_nguoi_dung','ten_nguoi_nhan','so_dien_thoai','dia_chi_chi_tiet','mac_dinh'], [users[i-1], `Người nhận ${i}`, `0987${String(i).padStart(6,'0')}`, `Địa chỉ giao hàng kiểm thử ${i}`, true]);
    created.dia_chi = 15;

    const categories = [];
    for (let i = 1; i <= 15; i++) categories.push(await insert('danh_muc', ['ten','duong_dan','mo_ta','ma_danh_muc_cha','thu_tu_hien_thi','dang_hoat_dong'], [`Danh mục kiểm thử ${batch}-${i}`, `test-${batch}-${i}`, 'Dữ liệu kiểm thử', i === 1 ? null : categories[(i-2) % categories.length], i, true]));
    created.danh_muc = categories;

    const products = [];
    for (let i = 1; i <= 15; i++) products.push(await insert('san_pham', ['ma_danh_muc','ten','duong_dan','ma_sku','thuong_hieu','mo_ta','gia_ban','gia_niem_yet','gia_khuyen_mai','ton_kho','ban_chay','dang_hoat_dong'], [categories[i-1], `Sách kiểm thử ${batch}-${i}`, `sach-test-${batch}-${i}`, `TEST-${batch}-${i}`, 'Kiểm thử', 'Sách dùng để kiểm tra liên kết dữ liệu', 50000 + i * 1000, 60000 + i * 1000, null, 20 + i, i % 2 === 0, true]));
    created.san_pham = products;

    for (let i = 1; i <= 15; i++) await insert('hinh_anh_san_pham', ['ma_san_pham','duong_dan_hinh_anh','anh_chinh','thu_tu_hien_thi'], [products[i-1], `https://example.test/books/${batch}/${i}.jpg`, true, 1]);
    created.hinh_anh_san_pham = 15;

    const carts = [];
    for (let i = 1; i <= 15; i++) carts.push(await insert('gio_hang', ['ma_nguoi_dung'], [users[i-1]]));
    created.gio_hang = carts;
    for (let i = 1; i <= 15; i++) await insert('chi_tiet_gio_hang', ['ma_gio_hang','ma_san_pham','so_luong'], [carts[i-1], products[i-1], i % 4 + 1]);
    created.chi_tiet_gio_hang = 15;

    const coupons = [];
    for (let i = 1; i <= 15; i++) coupons.push(await insert('ma_giam_gia', ['ma_khuyen_mai','loai_giam_gia','gia_tri_giam','don_hang_toi_thieu','giam_toi_da','gioi_han_su_dung','so_lan_da_dung','bat_dau_luc','ket_thuc_luc','ma_danh_muc_ap_dung','dang_hoat_dong'], [`TEST-${batch}-${i}`, i % 2 ? 'percent' : 'fixed', i % 2 ? 10 : 10000, 0, 20000, 100, 0, new Date(), new Date(Date.now()+30*86400000), categories[i-1], true]));
    created.ma_giam_gia = coupons;

    const orders = [];
    const states = ['pending','confirmed','shipping','completed','cancelled'];
    for (let i = 1; i <= 15; i++) orders.push(await insert('don_hang', ['ma_nguoi_dung','ma_khuyen_mai_id','ma_nhan_vien_phu_trach','ten_nguoi_nhan','sdt_nguoi_nhan','dia_chi_giao_hang','tam_tinh','tien_giam','phi_van_chuyen','tong_tien','phuong_thuc_thanh_toan','trang_thai'], [users[i-1], coupons[i-1], staff.ma, `Khách kiểm thử ${i}`, `0912${String(i).padStart(6,'0')}`, `Địa chỉ giao hàng kiểm thử ${i}`, 50000+i*1000, 0, 25000, 75000+i*1000, ['cod','bank_transfer','card'][i%3], states[(i-1)%states.length]]));
    created.don_hang = orders;

    for (let i = 1; i <= 15; i++) await insert('chi_tiet_don_hang', ['ma_don_hang','ma_san_pham','ten_san_pham','gia_ban','so_luong'], [orders[i-1], products[i-1], `Sách kiểm thử ${batch}-${i}`, 50000+i*1000, i%3+1]);
    created.chi_tiet_don_hang = 15;
    for (let i = 1; i <= 15; i++) await insert('lich_su_trang_thai_don', ['ma_don_hang','trang_thai_truoc','trang_thai_sau','nguoi_thay_doi','ghi_chu'], [orders[i-1], null, states[(i-1)%states.length], staff.ma, 'Tạo lịch sử kiểm thử']);
    created.lich_su_trang_thai_don = 15;
    for (let i = 1; i <= 15; i++) await insert('thanh_toan', ['ma_don_hang','phuong_thuc','so_tien','trang_thai','ma_giao_dich'], [orders[i-1], ['cod','bank_transfer','card'][i%3], 75000+i*1000, ['pending','paid','failed'][i%3], `TX-${batch}-${i}`]);
    created.thanh_toan = 15;
    for (let i = 1; i <= 15; i++) await insert('danh_gia', ['ma_nguoi_dung','ma_san_pham','ma_don_hang','diem_danh_gia','binh_luan','trang_thai','da_bao_cao','ly_do_bao_cao','trang_thai_bao_cao','ghi_chu_kiem_duyet','phan_hoi_quan_tri','nguoi_phan_hoi','thoi_gian_phan_hoi'], [users[i-1], products[i-1], orders[i-1], i%5+1, 'Đánh giá kiểm thử liên kết', 'approved', false, null, null, null, null, admin.ma, null]);
    created.danh_gia = 15;

    await db.commit();
    console.log(JSON.stringify({ batch, inserted: created }, null, 2));
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    await db.end();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
