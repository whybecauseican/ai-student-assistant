import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';

//import context to manage auth state
export const useAuth = () => {
  const navigate = useNavigate();

  const clearSession = () => {
    localStorage.clear();
    sessionStorage.clear(); // Also clear sessionStorage for backward compatibility
  };

  const handleLogin = async (token, email) => {
    try {

      //new logic: check if there is a cookie; can use the me route to check if user is authenticated 

      clearSession(); // Clean slate before login

      // Set new session data
      localStorage.setItem('token', token);
      localStorage.setItem('email', email);

      //remove this since this not a login service, this only get the userprofile
      //you can update context about user here insted of putting userprofile in local storage
      const userData = await authService.login(token, email);
      localStorage.setItem("userProfile", JSON.stringify(userData));

      // Remove token/email from URL after successful login
      window.history.replaceState({}, document.title, window.location.pathname);
      navigate("/home");
      return userData;
    } catch (error) {
      console.error("Login error:", error);
      // Clear session data if login fails
      await authService.clearSession();
      navigate("/");
    }
  };

  const handleLogout = async () => {
    try {
        clearSession(); // Clean slate before login

      // Clear any cookies
      document.cookie.split(";").forEach((c) => {
        document.cookie = c
          .replace(/^ +/, "")
            .replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
      });

      await authService.logout();
    } catch (error) {
      console.error("Error during logout:", error);
      // Fallback to home page if logout fails
      navigate("/");
    }
  };

  const checkAuthStatus = async () => {
 
    const user = await authService.getUser();
    return { isAuthenticated: !!(user), user };

  };

  
  //create another method for extractinng authentication information of the authenticated user

  return {
    handleLogin,
    handleLogout,
    checkAuthStatus
  };
};

export default useAuth; 