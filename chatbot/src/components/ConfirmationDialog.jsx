import { AlertTriangle, X } from 'lucide-react';

const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  type = "warning" // warning, danger, info
}) => {
  //check if confirmation dialog is open or not
  if (!isOpen) return null;

  const getTypeStyles = () => {
    switch (type) {
      case 'danger':
        return {
          iconColor: 'text-red-500',
          confirmButtonColor: 'bg-red-500 hover:bg-red-600 focus:ring-red-500',
          borderColor: 'border-red-200'
        };
      case 'info':
        return {
          iconColor: 'text-blue-500',
          confirmButtonColor: 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-500',
          borderColor: 'border-blue-200'
        };
      default: // warning
        return {
          iconColor: 'text-yellow-500',
          confirmButtonColor: 'bg-yellow-500 hover:bg-yellow-600 focus:ring-yellow-500',
          borderColor: 'border-yellow-200'
        };
    }
  };

  const styles = getTypeStyles();

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleConfirm = () => {
    //deleting convo and refetching chathistory
    onConfirm();
    //clost the Confirmation Dialog
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-transparent flex items-center justify-center z-50 animate-fadeIn"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full animate-slideIn border border-gray-200">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-full bg-gray-100 ${styles.iconColor}`}>
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message */}
        <div className={`mb-6 p-4 rounded-lg border ${styles.borderColor} bg-gray-50`}>
          <p className="text-gray-700 text-sm leading-relaxed">{message}</p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 justify-end mt-6">
          <button
            onClick={onClose}
            className="px-6 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200 font-medium border border-gray-300"
          >
            {cancelText}
          </button>
          <button
            onClick={handleConfirm}
            className="px-6 py-2 text-white bg-red-500 hover:bg-red-600 rounded-lg transition-all duration-200 font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 border-2 border-red-500"
            style={{
              backgroundColor: '#ef4444',
              color: '#ffffff',
              minWidth: '80px',
              display: 'inline-block'
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationDialog; 