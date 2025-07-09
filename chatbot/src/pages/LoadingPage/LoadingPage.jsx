

const LoadingScreen = ({ 
  message = "Taming the tamaraw... almost there!", 
  imageUrl = "src/assets/images/feutech-logo.png" 
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
      <div className="text-center">
        <img 
          src={imageUrl} 
          alt="Loading" 
          className="mx-auto mb-4 w-16 h-16 animate-spin" 
        />
        <p className="text-xl font-semibold text-gray-700">
          {message}
        </p>
      </div>
    </div>
  );
};

export default LoadingScreen;