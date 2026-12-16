import axios from 'axios';

export const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('token')}`
});

export const adminGet = (url, params) => axios.get(url, { headers: authHeaders(), params });
export const adminPost = (url, data) => axios.post(url, data, { headers: authHeaders() });
export const adminPut = (url, data) => axios.put(url, data, { headers: authHeaders() });
export const adminPatch = (url, data) => axios.patch(url, data, { headers: authHeaders() });
export const adminDelete = (url) => axios.delete(url, { headers: authHeaders() });

export const currency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value || 0));

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('vi-VN');
};

export const ORDER_STATUS_LABELS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy'
};

export const PAYMENT_STATUS_LABELS = {
  pending: 'Chờ thanh toán',
  paid: 'Đã thanh toán',
  failed: 'Thất bại',
  refunded: 'Đã hoàn tiền'
};

export const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
