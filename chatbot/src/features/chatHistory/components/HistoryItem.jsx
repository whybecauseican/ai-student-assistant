// React and hooks
import { useState, useEffect } from 'react';

// Third-party libraries
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Trash2 } from 'lucide-react';

// Internal components
import HighlightedText from "./HighlightedText";
import ConfirmationDialog from '../../../components/ConfirmationDialog';

// Services
import { deleteConversation } from '../services/chatHistoryService';

const markdownComponents = {
  code({ node, inline, className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || "");
    return !inline && match ? (
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={match[1]}
        PreTag="div"
        className="rounded-md"
        {...props}
      >
        {String(children).replace(/\n$/, "")}
      </SyntaxHighlighter>
    ) : (
      <code className={className} {...props}>
        {children}
      </code>
    );
  },
  ul({ node, ...props }) {
    return <ul className="list-disc pl-6 mb-4" {...props} />;
  },
  ol({ node, ...props }) {
    return <ol className="list-decimal pl-6 mb-4" {...props} />;
  },
  h1: ({ node, ...props }) => <h1 className="text-xl font-bold mb-4" {...props} />,
  h2: ({ node, ...props }) => <h2 className="text-lg font-bold mb-3" {...props} />,
  h3: ({ node, ...props }) => <h3 className="text-md font-bold mb-2" {...props} />,
  p: ({ node, ...props }) => <p className="mb-4" {...props} />,
  table: ({ node, ...props }) => (
    <div className="overflow-x-auto my-4">
      <table className="min-w-full border-collapse border-2 border-gray-500 table-auto" {...props} />
    </div>
  ),
  thead: ({ node, ...props }) => (
    <thead className="bg-gray-200" {...props} />
  ),
  tbody: ({ node, ...props }) => (
    <tbody className="bg-white divide-y divide-gray-300" {...props} />
  ),
  tr: ({ node, ...props }) => (
    <tr className="border-b-2 border-gray-300 hover:bg-gray-50" {...props} />
  ),
  th: ({ node, ...props }) => (
    <th className="px-6 py-3 text-center text-sm font-bold text-gray-800 uppercase tracking-wider border-r-2 border-gray-300 last:border-r-0" {...props} />
  ),
  td: ({ node, ...props }) => (
    <td className="px-6 py-3 text-center text-base text-gray-900 border-r-2 border-gray-300 last:border-r-0" {...props} />
  ),
};

const HistoryItem = ({ convoId, title, description, timestamp, onSelect, searchTerm, onDelete, isDeleting }) => {
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  // useEffect(() => {
  //   // console.log(`🔍 HistoryItem ${convoId} - showDeleteConfirmation changed to:`, showDeleteConfirmation);
  // }, [showDeleteConfirmation, convoId]);

  //Open the confirmationDialog
  const handleDeleteClick = (e) => {
    e.stopPropagation(); // Prevent triggering onSelect
    // console.log('🗑️ Delete button clicked for convoId:', convoId);
    // console.log('🗑️ Current isDeleting state:', isDeleting);
    // console.log('🗑️ About to show confirmation dialog');
    if (isDeleting) return;
    setShowDeleteConfirmation(true);
    // console.log('🗑️ showDeleteConfirmation set to true');
  };

  //function for deleting convo by calling api and refetching chathistory
  const handleConfirmDelete = async () => {
    // console.log('✅ Delete confirmed for convoId:', convoId);

    try {
      // console.log('🔄 Calling deleteConversation API...');
      await deleteConversation(convoId);
      // console.log('✅ Delete API call successful');
      onDelete?.(convoId);
    } catch (error) {
      // console.error('❌ Error deleting conversation:', error);
      alert('Failed to delete conversation. Please try again.');
    }
  };

  const handleCloseDialog = () => {
    // console.log('❌ Confirmation dialog closed');
    setShowDeleteConfirmation(false);
  };

  // Utility: Extract only the initial text before any table
  const getPreviewMarkdown = (text, max = 200) => {
    // If there's a table, only show the text before it
    const tableStart = text.indexOf('\n|');
    if (tableStart !== -1) {
      const beforeTable = text.slice(0, tableStart).trim();
      return beforeTable;
    }

    // If no table, truncate as before
    if (text.length <= max) return text;
    let idx = text.lastIndexOf('\n', max);
    if (idx === -1) idx = text.lastIndexOf(' ', max);
    if (idx === -1) idx = max;
    return text.slice(0, idx) + "...";
  };

  // Always unescape for markdown tables and code blocks
  let previewDescription = description;
  if (typeof previewDescription === 'string') {
    previewDescription = previewDescription.replace(/\\n/g, '\n').replace(/\\\|/g, '|').replace(/\\`/g, '`');
  }

  // Use the improved preview logic
  const displayDescription = getPreviewMarkdown(previewDescription, 200);

  return (
    <>
      <div
        className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-100/50 hover:shadow-xl hover:scale-[1.02] hover:border-emerald-200 transition-all duration-300 cursor-pointer overflow-hidden group relative"
        style={{ willChange: 'transform' }}
        onClick={onSelect}
      >
        <div className="p-6">
          {/* Header with gradient indicator */}
          <div className="relative">
            <div className="absolute left-0 top-0 w-1 h-full bg-gradient-to-b from-emerald-400 to-emerald-600 rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300"></div>
            
            {/* Title with Tooltip */}
            <h3
              className="text-lg font-semibold text-gray-800 truncate group-hover:text-emerald-700 transition-colors duration-300 pl-4"
              title={title}
            >
              <HighlightedText
                text={title.length > 50 ? title.substring(0, 50) + "..." : title}
                highlight={searchTerm}
              />
            </h3>
          </div>

          {/* Description with markdown rendering for preview only */}
          <div
            className="text-gray-600 text-sm line-clamp-3 overflow-hidden group-hover:text-gray-700 transition-colors duration-300 mt-3 pl-4 leading-relaxed"
            title={description}
          >
            <ReactMarkdown
              components={markdownComponents}
              remarkPlugins={[remarkGfm]}
            >
              {displayDescription}
            </ReactMarkdown>
          </div>

          {/* Timestamp and Delete Button */}
          <div className="mt-4 flex items-center justify-between pl-4">
            <div className="flex items-center gap-2">
              <div className="text-xs text-gray-500 bg-gray-50 px-3 py-1 rounded-full group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-all duration-300">
                {timestamp}
              </div>
            </div>
            <button
              onClick={handleDeleteClick}
              disabled={isDeleting}
              className={`p-2 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all duration-300 transform hover:scale-110 ${
                isDeleting ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-md'
              }`}
              title="Delete conversation"
            >
              {isDeleting ? (
                <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={showDeleteConfirmation}
        onClose={handleCloseDialog}
        onConfirm={handleConfirmDelete}
        title="Delete Conversation"
        message={`Are you sure you want to delete this conversation? "${title.length > 60 ? title.substring(0, 60) + "..." : title}" will be permanently removed and cannot be recovered.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
      />
    </>
  );
};

export default HistoryItem;
