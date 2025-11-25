import { Loader2 } from "lucide-react";

const LoadingScreen = ({ 
  message = "Loading... almost there!"
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
      <div className="text-center">
        <Loader2 
          className="mx-auto mb-4 w-16 h-16 animate-spin text-emerald-600" 
        />
        <p className="text-xl font-semibold text-gray-700">
          {message}
        </p>
      </div>
    </div>
  );
};

export default LoadingScreen;