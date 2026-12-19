import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';

export default function KetQuaThanhToan() {
  const [params] = useSearchParams();
  const status = params.get('status') || 'success';
  const orderId = params.get('orderId') || params.get('vnp_TxnRef') || '';
  const isSuccess = status === 'success' || params.get('vnp_ResponseCode') === '00';

  return (
    <div className="auth-wrap">
      <div className="auth-card" style={{ textAlign: 'center', maxWidth: 460 }}>
        {isSuccess ? <CheckCircle2 size={48} color="#2f855a" style={{ margin: '0 auto 10px' }} /> : <XCircle size={48} color="#c53030" style={{ margin: '0 auto 10px' }} />}
        <h1>{isSuccess ? 'Thanh toán thành công' : 'Thanh toán chưa thành công'}</h1>
        {orderId && <p style={{ color: '#666' }}>Mã đơn hàng: <strong>#{orderId}</strong></p>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
          <Link to="/don-hang" className="btn-primary">Xem đơn hàng</Link>
          <Link to="/" className="btn-secondary">Về trang chủ</Link>
        </div>
      </div>
    </div>
  );
}
