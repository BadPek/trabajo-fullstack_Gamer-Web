import { NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button/Button';
import { AdminCatalogoSection } from '@/components/organisms/AdminCatalogoSection/AdminCatalogoSection';
import { AdminContactoSection } from '@/components/organisms/AdminContactoSection/AdminContactoSection';
import { AdminPedidosSection } from '@/components/organisms/AdminPedidosSection/AdminPedidosSection';
import { useSesion } from '@/context/SesionContext';

const ADMIN_SECTIONS = [
  {
    key: 'catalogo',
    path: '/admin',
    end: true,
    label: 'Gestión de catálogo',
    icon: 'bi-controller',
  },
  {
    key: 'pedidos',
    path: '/admin/pedidos',
    end: false,
    label: 'Gestión pedidos',
    icon: 'bi-receipt',
  },
  {
    key: 'contacto',
    path: '/admin/contacto',
    end: false,
    label: 'Gestión contacto',
    icon: 'bi-envelope',
  },
];

const resolveSection = (pathname) => {
  const normalized = pathname.replace(/\/+$/, '') || '/admin';
  if (normalized === '/admin' || normalized === '/admin/catalogo') return 'catalogo';
  if (normalized === '/admin/pedidos') return 'pedidos';
  if (normalized === '/admin/contacto') return 'contacto';
  return null;
};

export const AdminPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { usuario, logout } = useSesion();

  const activeSectionKey = resolveSection(location.pathname);

  if (!activeSectionKey) {
    return <Navigate to="/admin" replace />;
  }

  const activeSection = ADMIN_SECTIONS.find((section) => section.key === activeSectionKey)
    || ADMIN_SECTIONS[0];

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <section className="bg-purple-light p-4 rounded-4 mb-4 border border-purple">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h1 className="h3 text-purple fw-bold mb-1">{activeSection.label}</h1>
            <p className="text-muted small mb-0">
              Sesión activa: <strong>{usuario?.correo}</strong>
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Button variant="outline-purple" onClick={handleLogout}>
              Cerrar sesión
            </Button>
          </div>
        </div>

        <nav
          aria-label="Secciones de administración"
          className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top border-purple border-opacity-25"
        >
          {ADMIN_SECTIONS.map((section) => (
            <NavLink
              key={section.key}
              to={section.path}
              end={section.end}
              className={({ isActive }) => {
                const active = isActive || (section.key === 'catalogo' && activeSectionKey === 'catalogo');
                return `btn btn-sm ${active ? 'btn-purple' : 'btn-outline-purple'}`;
              }}
            >
              <i className={`bi ${section.icon} me-1`}></i>
              {section.label}
            </NavLink>
          ))}
        </nav>
      </section>

      {activeSectionKey === 'catalogo' && <AdminCatalogoSection />}
      {activeSectionKey === 'pedidos' && <AdminPedidosSection />}
      {activeSectionKey === 'contacto' && <AdminContactoSection />}
    </>
  );
};
