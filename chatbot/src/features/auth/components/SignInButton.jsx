import { LogIn } from "lucide-react";
import { useAuth } from '../hooks/useAuth';

const SignInButton = () => {
  const { handleLogin } = useAuth();

  return (
    <button
      onClick={() => {
        handleLogin()
      }}
      className="px-6 md:px-8 py-3 md:py-4 text-base md:text-lg bg-emerald  
      hover:bg-[#005a30] text-white rounded-lg transition-colors duration-300 
      flex items-center justify-center gap-2 w-full sm:w-auto whitespace-nowrap"
      style={{ backgroundColor: '#006837' }}
    >
      <LogIn className="w-5 h-5 md:w-6 md:h-6" />
      Sign in with Microsoft
    </button>
  );
};

export default SignInButton; 