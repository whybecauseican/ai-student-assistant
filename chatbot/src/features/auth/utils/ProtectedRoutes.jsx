import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { useContext } from 'react';

const ProtectedRoutes = () => {
  const { isAuthenticated } = useContext(AuthContext);

  console.log('🛡️ ProtectedRoutes state:', { isAuthenticated });

  if (!isAuthenticated) {
    console.log('🛡️ User not authenticated, redirecting to /login');
    return <Navigate to="/login" />;
  }

  console.log('🛡️ User authenticated, rendering protected content');
  return <Outlet />;
};

export default ProtectedRoutes;
