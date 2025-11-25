import { useState, useEffect } from "react";
import { AiOutlineSearch } from "react-icons/ai";
import { useNavigate } from "react-router-dom";
import { useChatHistory } from "../../features/chatHistory/hooks/useChatHistory";
import HistoryItem from "../../features/chatHistory/components/HistoryItem";

const ChatHistoryPage = () => {
    const { chatHistory, isLoading, error, refetchChatHistory, setChatHistory } = useChatHistory();
    const [searchTerm, setSearchTerm] = useState("");

    //convoIds of convos that are to be deleted
    const [deletingIds, setDeletingIds] = useState(new Set());
    const navigate = useNavigate();

    //updating chatHistory 
    const handleDelete = async (convoId) => {
        // console.log('Handling delete for conversation:', convoId);
        if (deletingIds.has(convoId)) return; // Prevent duplicate deletion attempts

        try {
            setDeletingIds(prev => new Set([...prev, convoId]));

            // Optimistically update UI
            // console.log('Updating UI before API call');
            const updatedHistory = chatHistory.filter(chat => chat._id !== convoId);
            setChatHistory(updatedHistory);

            // Refetch to sync with server
            // console.log('Refetching chat history...');
            await refetchChatHistory();
            // console.log('Chat history refetched successfully');
        } catch (error) {
            console.error('Error handling deletion:', error);
            // Revert optimistic update on error
            refetchChatHistory();
            alert('Failed to delete conversation. Please try again.');
        } finally {
            setDeletingIds(prev => {
                const next = new Set(prev);
                next.delete(convoId);
                return next;
            });
        }
    };

    const filteredChats = chatHistory.filter((chat) =>
        !chat.isDeleted && (
            chat.messages[0]?.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
            chat.messages[1]?.text.toLowerCase().includes(searchTerm.toLowerCase())
        )
    );

    return (
        <div className="flex flex-col h-full bg-transparent overflow-hidden">
            {/* Header Section */}
            <div className="flex-shrink-0 p-6 bg-white/80 backdrop-blur-sm shadow-sm border-b border-gray-100">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Chat History</h1>
                        <p className="text-sm text-gray-600 mt-1">
                            {filteredChats.length} conversation{filteredChats.length !== 1 ? "s" : ""} found
                        </p>
                    </div>
                </div>
                
                {/* Search Box */}
                <div className="relative max-w-md">
                    <input
                        type="text"
                        placeholder="Search conversations..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-4 pr-12 py-3 bg-gray-50/50 border border-gray-200/50 rounded-xl focus:outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100 focus:bg-white transition-all duration-300 placeholder-gray-400"
                    />
                    <div className="absolute right-4 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                        {searchTerm && (
                            <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full font-medium">
                                {filteredChats.length}
                            </span>
                        )}
                        <AiOutlineSearch className="h-5 w-5 text-gray-400" />
                    </div>
                </div>
            </div>

            {/* Chat History List - Fixed scrolling container */}
            <div className="flex-1 min-h-0 overflow-hidden">
                <div className="h-full overflow-y-auto py-6 px-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                    <div className="max-w-4xl mx-auto space-y-4">
                        {isLoading ? (
                            <div className="flex items-center justify-center h-64">
                                <div className="text-center">
                                    <div className="inline-flex items-center gap-3 px-6 py-3 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-100">
                                        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                                        <span className="text-gray-600 font-medium">Loading chat history...</span>
                                    </div>
                                </div>
                            </div>
                        ) : error ? (
                            <div className="flex items-center justify-center h-64">
                                <div className="text-center p-6 bg-red-50 rounded-2xl border border-red-200">
                                    <p className="text-red-600 font-medium text-lg">{error}</p>
                                    <p className="text-red-500 text-sm mt-2">Please try refreshing the page</p>
                                </div>
                            </div>
                        ) : filteredChats.length > 0 ? (
                            filteredChats.map((chat, index) => (
                                <div 
                                    key={chat._id}
                                    className="opacity-0 animate-fade-in-up"
                                    style={{
                                        animationDelay: `${index * 50}ms`,
                                        animationFillMode: 'forwards'
                                    }}
                                >
                                    <HistoryItem
                                        convoId={chat._id}
                                        title={chat.messages[0]?.text || "New Conversation"}
                                        description={chat.messages[1]?.text || "No response yet"}
                                        timestamp={new Date(chat?.createdAt).toLocaleString()}
                                        onSelect={() => navigate(`/chatbot?convoId=${chat._id}`)}
                                        searchTerm={searchTerm}
                                        onDelete={handleDelete}
                                        isDeleting={deletingIds.has(chat._id)}
                                    />
                                </div>
                            ))
                        ) : (
                            <div className="flex flex-col items-center justify-center h-64 text-center">
                                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-lg border border-gray-100 max-w-md">
                                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <AiOutlineSearch className="w-8 h-8 text-gray-400" />
                                    </div>
                                    <h3 className="text-xl font-semibold text-gray-700 mb-2">
                                        {searchTerm ? "No matches found" : "No conversations yet"}
                                    </h3>
                                    <p className="text-gray-500">
                                        {searchTerm 
                                            ? "Try a different search term or start a new conversation" 
                                            : "Start a new chat with the assistant to begin your conversation history"
                                        }
                                    </p>
                                    {!searchTerm && (
                                        <button
                                            onClick={() => navigate('/chatbot')}
                                            className="mt-4 px-6 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-300 transform hover:scale-105 font-medium"
                                        >
                                            Start New Chat
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatHistoryPage;
