import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '@/components/templates/MainLayout/MainLayout';
import { AdminRoute } from '@/components/templates/AdminRoute/AdminRoute';
import { GuestRoute } from '@/components/templates/GuestRoute/GuestRoute';
import { SesionProvider, useSesion } from '@/context/SesionContext';
import { HomePage } from '@/pages/HomePage';
import { CatalogPage } from '@/pages/CatalogPage';
import { DetailPage } from '@/pages/DetailPage';
import { CartPage } from '@/pages/CartPage';
import { ContactPage } from '@/pages/ContactPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { AboutPage } from '@/pages/AboutPage';
import { NewsPage } from '@/pages/NewsPage';
import { LoginPage } from '@/pages/LoginPage';
import { AdminPage } from '@/pages/AdminPage';
import { useCart } from '@/hooks/useCart';
import { dismissStorageWarning, useStorageWarning } from '@/utils/sessionStorageUtils';

function AppContent() {
  const cart = useCart();
  const { usuario } = useSesion();
  const storageWarning = useStorageWarning();

  return (
    <BrowserRouter>
      <MainLayout cartCount={cart.totalCount}>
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
                currentUser={usuario}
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
          <Route path="/registro" element={<GuestRoute><RegisterPage /></GuestRoute>} />
          <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/noticias" element={<NewsPage />} />
          <Route path="/nosotros" element={<AboutPage />} />
          <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
          <Route path="*" element={<div className="alert alert-warning">Página no encontrada.</div>} />
        </Routes>
      </MainLayout>
    </BrowserRouter>
  );
}

export function App() {
  return (
    <SesionProvider>
      <AppContent />
    </SesionProvider>
  );
}

export default App;
