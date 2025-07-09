import { LogOut } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const SignOutButton = () => {
  const { handleLogout } = useAuth();

  return (
    <button
      onClick={handleLogout}
      className="flex items-center p-3 w-full mt-8 text-red-600 hover:bg-red-100 rounded-lg transition-all font-medium justify-center border border-red-200 bg-white shadow hover:scale-105 hover:shadow-xl active:scale-95 group"
    >
      <LogOut className="w-6 h-6 mr-2 transition-transform duration-200 group-hover:-rotate-12" />
      <span className="ml-1">Logout</span>
    </button>
  );
};

export default SignOutButton; 