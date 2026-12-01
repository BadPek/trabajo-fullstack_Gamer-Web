import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MainLayout } from '@/components/templates/MainLayout/MainLayout';
import { HomePage } from '@/pages/HomePage';
import { CatalogPage } from '@/pages/CatalogPage';
import { DetailPage } from '@/pages/DetailPage';
import { CartPage } from '@/pages/CartPage';
import { ContactPage } from '@/pages/ContactPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { AboutPage } from '@/pages/AboutPage';
import { NewsPage } from '@/pages/NewsPage';
import { LoginPage } from '@/pages/LoginPage';
import { AdminLoginPage } from '@/pages/AdminLoginPage';
import { AdminPage } from '@/pages/AdminPage';
import { useCart } from '@/hooks/useCart';
import {
  getAccessToken,
  getAdminUser,
  logout as logoutAdmin,
  refrescar as refrescarAdmin,
  suscribirSesion,
  tieneMarcaAdminActiva,
} from '@/services/authApi';
import { dismissStorageWarning, useStorageWarning } from '@/utils/sessionStorageUtils';
import {
  authenticateUser,
  clearActiveUser,
  getActiveUser,
  registerUser,
  setActiveUser,
} from '@/utils/sessionUtils';

export function App() {
  const cart = useCart();
  const [currentUser, setCurrentUser] = useState(getActiveUser);
  const [adminUser, setAdminUser] = useState(getAdminUser);
  const storageWarning = useStorageWarning();

  useEffect(() => {
    const unsubscribe = suscribirSesion(setAdminUser);
    if (tieneMarcaAdminActiva() && !getAccessToken()) {
      refrescarAdmin().catch(() => {});
    }
    return unsubscribe;
  }, []);

  const handleLogin = (email, password) => {
    const user = authenticateUser(email, password);
    if (!user) return null;
    setActiveUser(user);
    setCurrentUser(user);
    return user;
  };

  const handleRegister = (user) => {
    const result = registerUser(user);
    if (result.user) setCurrentUser(result.user);
    return result;
  };

  const handleLogout = () => {
    clearActiveUser();
    setCurrentUser(null);
  };

  return (
    <BrowserRouter>
      <MainLayout
        cartCount={cart.totalCount}
        currentUser={currentUser}
        onLogout={handleLogout}
        adminUser={adminUser}
        onAdminLogout={logoutAdmin}
      >
        {storageWarning && (
          <div className="alert alert-warning d-flex justify-content-between align-items-start gap-3" role="alert">
            <span>{storageWarning}</span>
            <button
              type="button"
              className="btn-close"
              aria-label="Cerrar aviso de almacenamiento"
              onClick={dismissStorageWarning}
            />
          </div>
        )}
        <Routes>
          <Route path="/" element={<HomePage onAddToCart={cart.addToCart} />} />
          <Route path="/productos" element={<CatalogPage onAddToCart={cart.addToCart} />} />
          <Route path="/detalle/:id" element={<DetailPage onAddToCart={cart.addToCart} />} />
          <Route
            path="/carrito"
            element={(
              <CartPage
                cartItems={cart.cartItems}
                coupon={cart.coupon}
                currentUser={currentUser}
                onApplyCoupon={cart.applyCoupon}
                onClearCart={cart.clearCart}
                onClearCoupon={cart.clearCoupon}
                onRemoveItem={cart.removeFromCart}
                onUpdateQuantity={cart.updateQuantity}
                onCheckout={cart.clearCart}
              />
            )}
          />
          <Route path="/contacto" element={<ContactPage />} />
          <Route path="/registro" element={<RegisterPage onRegister={handleRegister} />} />
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route path="/noticias" element={<NewsPage />} />
          <Route path="/nosotros" element={<AboutPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<div className="alert alert-warning">Página no encontrada.</div>} />
        </Routes>
      </MainLayout>
    </BrowserRouter>
  );
}

export default App;