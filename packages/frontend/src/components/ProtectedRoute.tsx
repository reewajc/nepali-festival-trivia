import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAdminStore } from '../store/useAdminStore';

interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const isAuthenticated = useAdminStore((state) => state.isAuthenticated());

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}
