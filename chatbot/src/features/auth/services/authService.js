export const authService = {

  login() {
    try {
      const redirectUri = window.location.origin;
      window.location.replace(`/api/auth/login?redirect_uri=${encodeURIComponent(redirectUri)}`);
      //for testing 
      // window.location.replace(`/home/?redirect_uri=${encodeURIComponent(redirectUri)}`);
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  },

  // async logout() {
  //   try {
  //     // Step 1: Call backend logout API
  //     const response = await fetch("/api/logout", {
  //       method: "POST",
  //       credentials: "include", // include cookies
  //     });

  //     if (!response.ok) {
  //       throw new Error("Failed to logout from backend");
  //     }

  //     // Step 2: Redirect to Microsoft logout URL
  //     const logoutUrl = "https://login.microsoftonline.com/common/oauth2/v2.0/logout?post_logout_redirect_uri=http://172.31.6.49:3000/";
  //     window.location.replace(logoutUrl);

  //   } catch (error) {
  //     console.error("Logout error:", error);
  //     // Optionally show a toast or alert to the user
  //   }
  // },

  // logout() {
  //   try {
  //     window.location.replace(`/api/auth/logout`);
  //   } catch (error) {
  //     console.error("Login error:", error);
  //     throw error;
  //   }
  // },
  async logout() {
    try {
      // Step 1: Call backend logout API
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include", // Include cookies in request
      });

      if (!response.ok) {
        throw new Error("Failed to logout from backend");
      }

      // Step 2: Notify other tabs to logout
      localStorage.setItem('logout', Date.now());

      // Step 3: Redirect to Microsoft logout (if configured)
      const redirectUri = import.meta.env.VITE_FRONTEND_URL || window.location.origin;
      const logoutUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/logout?post_logout_redirect_uri=${encodeURIComponent(redirectUri)}/`;
      window.location.href = logoutUrl;

    } catch (error) {
      console.error("Logout error:", error);
      // Optionally show a toast or alert to the user
    }
  },

  // async getUser() {
  //   try {
  //     const response = await fetch('api/auth/me');
  //     if (!response.ok) {
  //       throw new Error('Failed to fetch user data');
  //     }
  //     const user = await response.json();
  //     return user;
  //   } catch (error) {
  //     console.error("Get User error:", error);
  //     throw error;
  //   }
  // },

  async checkAuth() {
    try {
      // console.log('🌐 Making auth status request to /api/auth/status');
      const response = await fetch('/api/auth/status', { credentials: 'include' });
      // console.log('🌐 Auth status response:', response.status, response.statusText);

      if (!response.ok) {
        // console.log('🌐 Auth status response not ok:', response.status);
        throw new Error('Failed to check authentication status');
      }

      const result = await response.json();
      // console.log('🌐 Auth status result:', result);

      const returnValue = result.isAuthenticated ? result.user : null;
      // console.log('🌐 Returning from checkAuth:', returnValue);
      return returnValue;
    } catch (error) {
      console.error("🌐 Auth check error:", error);
      return null; // Return null instead of throwing to prevent app crash
    }
  },
}; 