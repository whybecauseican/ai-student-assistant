import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { useContext } from 'react';

const ProtectedRoutes = () => {
  const { isAuthenticated, isLoading } = useContext(AuthContext);

  // console.log('🛡️ ProtectedRoutes state:', { isAuthenticated, isLoading });

  // Wait for auth check to complete without showing loading screen
  // (let the existing Suspense fallback handle loading display)
  if (isLoading) {
    // console.log('🛡️ Auth check in progress, waiting...');
    return null;
  }

  // Only redirect to login after auth check is complete and user is not authenticated
  if (!isAuthenticated) {
    // console.log('🛡️ User not authenticated, redirecting to /login');
    return <Navigate to="/login" />;
  }

  // console.log('🛡️ User authenticated, rendering protected content');
  return <Outlet />;
};

export default ProtectedRoutes;
