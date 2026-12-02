import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getAccessToken,
  getUsuario,
  limpiarSesionMemoria,
  login as loginApi,
  logout as logoutApi,
  refrescar,
  registrar as registrarApi,
  SESSION_FLAG,
  suscribirSesion,
  tieneMarcaSesionActiva,
} from '@/services/authApi';

const SesionContext = createContext(null);

export const SesionProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(getUsuario);
  const [cargando, setCargando] = useState(() => tieneMarcaSesionActiva() && !getAccessToken());

  useEffect(() => {
    let active = true;
    const unsubscribe = suscribirSesion((nextUser) => {
      if (active) {
        setUsuario(nextUser);
      }
    });

    const handleStorage = (event) => {
      if (event.key !== null && event.key !== SESSION_FLAG) return;

      const flagRemoved = event.key === null || event.newValue !== '1';
      if (flagRemoved) {
        limpiarSesionMemoria();
        return;
      }

      if (!getAccessToken()) {
        refrescar().catch(() => {});
      }
    };

    window.addEventListener('storage', handleStorage);

    if (tieneMarcaSesionActiva() && !getAccessToken()) {
      refrescar()
        .catch(() => {})
        .finally(() => {
          if (active) {
            setCargando(false);
          }
        });
    } else {
      setCargando(false);
    }

    return () => {
      active = false;
      window.removeEventListener('storage', handleStorage);
      unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      usuario,
      cargando,
      login: loginApi,
      registrar: registrarApi,
      logout: logoutApi,
    }),
    [usuario, cargando]
  );

  return (
    <SesionContext.Provider value={value}>
      {children}
    </SesionContext.Provider>
  );
};

export const useSesion = () => {
  const context = useContext(SesionContext);
  if (!context) {
    throw new Error('useSesion debe usarse dentro de un SesionProvider.');
  }
  return context;
};
