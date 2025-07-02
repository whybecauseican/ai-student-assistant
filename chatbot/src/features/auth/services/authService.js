export const authService = {
  async login(token, email) {
    try {
      const response = await fetch(`https://edith.feutech.edu.ph/api/v1/account/user?access_token=${token}&identification=${email}`);
      if (!response.ok) {
        throw new Error('Failed to fetch user data');
      }
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Login error:", error);
      await this.clearSession();
      throw error;
    }
  },

  async logout() {
    try {
      // Redirect to Microsoft logout URL
      // cannot redirect home page because uri might not be included in azure AD(Active Directory)
      const logoutUrl = "https://login.microsoftonline.com/common/oauth2/v2.0/logout?post_logout_redirect_uri=http://172.31.6.49:3000/";
      window.location.replace(logoutUrl);

    } catch (error) {
      console.error("Logout error:", error);
      throw error;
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
      const response = await fetch('/api/me', { credentials: 'include' });
      if (!response.ok) {
        throw new Error('Failed to fetch user data');
      }
      const user = await response.json();
      return user;
    } catch (error) {
      console.error("Get User error:", error);
      throw error;
    }
  },
}; 