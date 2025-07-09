import templatelogo from "../../assets/images/template-logo.png";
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
            Feubie
          </h1>

          <p className="text-lg md:text-xl text-gray-600 mb-8 md:mb-12 max-w-lg">
            Your intelligent companion for all things FEU. Get instant answers, guidance,
            and support through our advanced chatbot designed specifically for our school community.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            {/* Learn More Button */}
            <button
              className="px-6 md:px-8 py-3 md:py-4 text-base md:text-lg border-2 border-emerald  
              text-[#006837] hover:bg-green-50 rounded-lg transition-colors duration-300 
              w-full sm:w-auto whitespace-nowrap"
            >
              Learn More
            </button>

            <SignInButton />
          </div>
        </div>

        {/* Right Section - Background Image */}
        <div className="h-[300px] md:h-auto order-1 md:order-2 relative">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${templatelogo})` }}
          >
            <div className="absolute inset-0 bg-green-900/30" />
          </div>
        </div>
      </div>


    </div>
  );

};

export default LandingPage;