import { LogOut } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const SignOutButton = ({ collapsed = false }) => {
  const { handleLogout } = useAuth();

  return (
    <button
      onClick={handleLogout}
      className={`relative flex items-center ${collapsed ? 'justify-center p-3' : 'justify-center gap-3 p-4'} w-full text-red-600 hover:text-white bg-gradient-to-r from-red-50 to-pink-50 hover:from-red-500 hover:to-pink-500 rounded-xl transition-all duration-300 font-medium border border-red-200/50 hover:border-red-400 shadow-lg hover:shadow-xl hover:shadow-red-200 transform hover:scale-[1.02] active:scale-95 group overflow-hidden`}
      title={collapsed ? "Sign Out" : undefined}
    >
      {/* Background animation */}
      <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-pink-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
      
      {/* Icon */}
      <div className="relative z-10">
        <LogOut className="w-5 h-5 transition-all duration-300 group-hover:rotate-12 group-hover:scale-110" />
      </div>
      
      {/* Text - only show when not collapsed */}
      {!collapsed && (
        <span className="relative z-10 font-semibold text-sm transition-all duration-300 opacity-0 animate-fade-in-up" style={{ animationDelay: '100ms', animationFillMode: 'forwards' }}>
          Sign Out
        </span>
      )}

      {/* Tooltip for collapsed state */}
      {collapsed && (
        <div className="absolute left-full ml-2 px-3 py-1 bg-gray-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap z-50">
          Sign Out
          <div className="absolute top-1/2 left-0 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-800 rotate-45"></div>
        </div>
      )}

      {/* Subtle glow effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-red-400 to-pink-400 opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-300"></div>
    </button>
  );
};

export default SignOutButton; 