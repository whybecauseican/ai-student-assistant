// Background removed - using gradient instead
import SignInButton from '../../features/auth/components/SignInButton';

import { useNavigate } from "react-router-dom";
import { useEffect, useContext } from 'react';

// import { useAuth } from '../../features/auth/hooks/useAuth';
import { AuthContext } from '../../features/auth/context/AuthContext.jsx';

const LandingPage = () => {
  const navigate = useNavigate();
  // const { handleLogin } = useAuth();
  const { isAuthenticated, refreshAuth } = useContext(AuthContext);

  useEffect(() => {
    // refreshAuth();
    // you can delete from here 
    // const queryString = window.location.search;
    // const urlParams = new URLSearchParams(queryString);

    // const token = urlParams.get('token');
    // const email = urlParams.get('email');



    // if (token && email) {
    //   handleLogin(token, email);
    //   return;
    // }

    //to here since backend will handle this logic
    // const { isAuthenticated } = checkAuthStatus();
    // const { isAuthenticated } = checkAuthStatus();

    if (isAuthenticated) {
      navigate("/");
    }

  }, [navigate, isAuthenticated]);

  return (
    <div className="flex flex-col w-full overflow-x-hidden">
      {/* Hero Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 min-h-screen">
        {/* Left Section */}
        <div className="flex flex-col justify-center items-start p-8 md:p-16 bg-white order-2 md:order-1">
          <h1 className="text-4xl md:text-6xl font-bold mb-4 text-green-700">
            AI Assistant
          </h1>

          <p className="text-lg md:text-xl text-gray-600 mb-8 md:mb-12 max-w-lg">
            Your intelligent companion for university information. Get instant answers, guidance,
            and support through our advanced chatbot designed specifically for our school community.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <SignInButton />
          </div>
        </div>

        {/* Right Section - Gradient Background */}
        <div className="h-[300px] md:h-auto order-1 md:order-2 relative">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 via-green-500 to-teal-500">
            <div className="absolute inset-0 bg-gradient-to-t from-green-900/50 to-transparent" />
          </div>
        </div>
      </div>


    </div>
  );

};

export default LandingPage;