// import { createContext, useContext, useEffect, useState, useCallback } from 'react';

// import { checkAuth } from '../services/authService'; // assuming it returns { user } or null

// const AuthContext = createContext();

// export const AuthProvider = ({ children }) => {
//   const [user, setUser] = useState(null); // null = not checked yet
//   const [isLoading, setIsLoading] = useState(true);

//   const refreshAuth = useCallback(async () => {
//     setIsLoading(true);
//     try {
//       const result = await checkAuth();
//       if (result?.name) {
//         setUser(result.name);
//       } else {
//         setUser(null);
//       }
//     } catch (err) {
//       console.error('Auth check failed:', err);
//       setUser(null);
//     } finally {
//       setIsLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     refreshAuth();
//   }, [refreshAuth]);

//   return (
//     <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, refreshAuth }}>
//       {children}
//     </AuthContext.Provider>
//   );
// };

// export const useAuth = () => {
//   return useContext(AuthContext);
// };


import { createContext, useState } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  return (
    <AuthContext.Provider value={{ user, setUser, isLoading, setIsLoading }}>
      {children}
    </AuthContext.Provider>
  );
};
