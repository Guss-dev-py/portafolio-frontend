import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { SESSION_EXPIRED } from '../../api/client';

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  try {
    const raw = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(raw));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function AuthGuard() {
  const { pathname } = useLocation();
  const [rejected, setRejected] = useState(false);

  useEffect(() => {
    const onExpired = () => setRejected(true);
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, []);

  const token = localStorage.getItem('token');

  if (rejected || !isTokenValid(token)) {
    const expired = rejected || token !== null;
    return (
      <Navigate
        to="/admin/login"
        replace
        state={expired
          ? { message: 'Tu sesión expiró, volvé a iniciar sesión', from: pathname }
          : undefined}
      />
    );
  }

  return <Outlet />;
}
