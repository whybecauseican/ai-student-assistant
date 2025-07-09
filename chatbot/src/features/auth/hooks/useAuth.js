// import { useContext, useCallback } from 'react';
// import { AuthContext } from '../context/AuthContext.js';
import { authService } from '../services/authService';

//import context to manage auth state
export const useAuth = () => {

  const handleLogin = () => {
    try {
      authService.login();
    } catch (error) {
      console.error("HandleLogin error:", error);
    }
  };

  const handleLogout = () => {
    try {
      authService.logout();
    } catch (error) {
      console.error("HandleLogout error:", error);
    }
  };

  return {
    handleLogin,
    handleLogout
  };
};

export default useAuth; 