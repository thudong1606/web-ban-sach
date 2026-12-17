import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('pinkly-cart') || '[]'));
  const [favorites, setFavorites] = useState(() => JSON.parse(localStorage.getItem('pinkly-favorites') || '[]'));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [toast, setToast] = useState(null);

  useEffect(() => {
    localStorage.setItem('pinkly-cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    axios.get('/api/cart', { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => {
        const items = (response.data.items || []).map((item) => ({
          id: item.product_id,
          cartItemId: item.id,
          name: item.name,
          slug: item.slug,
          price: Number(item.price),
          stock: Number(item.stock),
          quantity: Number(item.quantity),
          image: item.image_url
        }));
        setCart(items);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => localStorage.setItem('pinkly-favorites', JSON.stringify(favorites)), [favorites]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || user?.role !== 'customer') return;
    const headers = { Authorization: `Bearer ${token}` };
    const savedGuestFavorites = JSON.parse(localStorage.getItem('pinkly-favorites') || '[]');
    Promise.all(savedGuestFavorites.map((product) => axios.post('/api/favorites', { productId: product.id }, { headers }).catch(() => null)))
      .then(() => axios.get('/api/favorites', { headers }))
      .then(({ data }) => setFavorites(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, [user]);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__pinklyToast);
    window.__pinklyToast = window.setTimeout(() => setToast(null), 2600);
  };

  const addToCart = async (product, quantity = 1) => {
    const qtyToAdd = Math.max(1, Number(quantity) || 1);
    const token = localStorage.getItem('token');
    const stock = Number(product.stock ?? 999);
    const current = cart.find((item) => item.id === product.id)?.quantity || 0;
    if (stock <= 0) { notify('Sản phẩm hiện đã hết hàng', 'error'); return false; }
    if (current + qtyToAdd > stock) { notify('Số lượng đã đạt giới hạn tồn kho', 'error'); return false; }

    if (token) {
      try {
        await axios.post('/api/cart', { productId: product.id, quantity: qtyToAdd }, { headers: { Authorization: `Bearer ${token}` } });
        const response = await axios.get('/api/cart', { headers: { Authorization: `Bearer ${token}` } });
        setCart((response.data.items || []).map((item) => ({ id: item.product_id, cartItemId: item.id, name: item.name, slug: item.slug, price: Number(item.price), stock: Number(item.stock), quantity: Number(item.quantity), image: item.image_url })));
      } catch (error) {
        notify(error.response?.data?.message || 'Không thể thêm vào giỏ hàng', 'error');
        return false;
      }
    } else {
      setCart((items) => {
        const found = items.find((item) => item.id === product.id);
        return found
          ? items.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + qtyToAdd } : item)
          : [...items, { ...product, quantity: qtyToAdd }];
      });
    }
    notify(qtyToAdd > 1 ? `Đã thêm ${qtyToAdd} cuốn sách vào giỏ hàng` : 'Đã thêm sách vào giỏ hàng');
    return true;
  };

  const updateQuantity = async (id, quantity) => {
    const token = localStorage.getItem('token');
    const item = cart.find((entry) => entry.id === id);
    if (!item) return;
    if (quantity <= 0) { await removeFromCart(id); return; }
    if (quantity > Number(item.stock ?? 999)) { notify('Số lượng đã vượt quá tồn kho', 'error'); return; }

    setCart((items) => items.map((entry) => entry.id === id ? { ...entry, quantity } : entry));
    if (token && item.cartItemId) {
      try {
        await axios.put(`/api/cart/${item.cartItemId}`, { quantity }, { headers: { Authorization: `Bearer ${token}` } });
      } catch (error) { notify(error.response?.data?.message || 'Không thể cập nhật giỏ hàng', 'error'); }
    }
  };

  const removeFromCart = async (id) => {
    const token = localStorage.getItem('token');
    const item = cart.find((entry) => entry.id === id);
    setCart((items) => items.filter((entry) => entry.id !== id));
    if (token && item?.cartItemId) {
      try { await axios.delete(`/api/cart/${item.cartItemId}`, { headers: { Authorization: `Bearer ${token}` } }); }
      catch (error) { notify(error.response?.data?.message || 'Không thể xóa sản phẩm', 'error'); }
    }
  };

  const toggleFavorite = async (product) => {
    const exists = favorites.some((item) => item.id === product.id);
    const token = localStorage.getItem('token');
    if (token && user?.role === 'customer') {
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        if (exists) await axios.delete(`/api/favorites/${product.id}`, config);
        else await axios.post('/api/favorites', { productId: product.id }, config);
      } catch (error) {
        notify(error.response?.data?.message || 'Không thể cập nhật sách yêu thích', 'error');
        return;
      }
    }
    setFavorites((items) => exists ? items.filter((item) => item.id !== product.id) : [...items, product]);
    notify(exists ? 'Đã bỏ khỏi yêu thích' : 'Đã thêm vào yêu thích');
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    notify('Đã đăng xuất');
  };

  const value = useMemo(() => ({
    cart, favorites, user, setUser, logout, toast, notify, addToCart, updateQuantity,
    removeFromCart,
    toggleFavorite,
    cartCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }), [cart, favorites, user, toast]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
