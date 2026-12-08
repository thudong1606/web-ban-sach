import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import { Login, Register } from './pages/Auth';
import Account from './pages/Account';
import Favorites from './pages/Favorites';
import { About, Contact } from './pages/Info';
import AdminProducts from './pages/AdminProducts';
import AdminAiTraining from './pages/AdminAiTraining';

export default function App() {
  return <Layout><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/shop" element={<Shop />} />
    <Route path="/product/:slug" element={<ProductDetail />} />
    <Route path="/cart" element={<Cart />} />
    <Route path="/favorites" element={<Favorites />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/account" element={<Account />} />
    <Route path="/about" element={<About />} />
    <Route path="/contact" element={<Contact />} />
    <Route path="/admin/products" element={<AdminProducts />} />
    <Route path="/admin/ai-training" element={<AdminAiTraining />} />
  </Routes></Layout>;
}
