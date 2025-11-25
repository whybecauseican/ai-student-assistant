import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import ChatWindow from "../../features/chatbot/components/ChatWindow";
import InputChatBox from "../../features/chatbot/components/ChatInput";
import useChat from "../../features/chatbot/hooks/useChat";
// import universityLogo from "../../assets/images/university-logo.png";
import { fetchBookmarks, createBookmark, deleteBookmark } from "../../features/bookmarks/services/bookmarkService";
import { buildBookmarkKeyFromMessage, buildBookmarkKeyFromBookmark } from "../../features/bookmarks/utils/bookmarkUtils";

const Chatbot = () => {

    const location = useLocation();
    const params = new URLSearchParams(location.search);

    const convoIdFromUrl = params.get("convoId");
    const initialTopic = params.get("topic");
    const bookmarkIdFromUrl = params.get("bookmarkId");

    const isNewChat = !convoIdFromUrl;

    const messagesEndRef = useRef(null);
    const [bookmarks, setBookmarks] = useState([]);
    const [bookmarkLookup, setBookmarkLookup] = useState(new Map());
    const [bookmarkBusyKeys, setBookmarkBusyKeys] = useState(new Set());

    const {
        messages,
        currentConvoId,
        conversationStartTime,
        isLoading,
        submitInput,
        modelInfo,
        userTokenUsage,
    } = useChat(convoIdFromUrl, { initialTopic });

    const refreshBookmarkLookup = useCallback((list) => {
        const map = new Map();
        list.forEach((bookmark) => {
            const key = buildBookmarkKeyFromBookmark(bookmark);
            if (key) {
                map.set(key, bookmark);
            }
        });
        setBookmarkLookup(map);
    }, []);

    const loadBookmarks = useCallback(async () => {
        try {
            const data = await fetchBookmarks();
            setBookmarks(data);
            refreshBookmarkLookup(data);
        } catch (error) {
            console.error("Failed to load bookmarks:", error);
        }
    }, [refreshBookmarkLookup]);

    useEffect(() => {
        loadBookmarks();
    }, [loadBookmarks]);

    //scroll to end of messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        refreshBookmarkLookup(bookmarks);
    }, [bookmarks, refreshBookmarkLookup]);

    const activeBookmark = useMemo(() => {
        if (!bookmarkIdFromUrl) return null;
        return bookmarks.find((bookmark) => bookmark._id === bookmarkIdFromUrl) || null;
    }, [bookmarks, bookmarkIdFromUrl]);

    const handleBookmarkToggle = useCallback(async (message, messageIndex) => {
        if (!currentConvoId) {
            alert("Please wait for the conversation to start before bookmarking messages.");
            return;
        }

        const key = buildBookmarkKeyFromMessage(currentConvoId, { ...message, index: messageIndex });
        if (!key) return;

        setBookmarkBusyKeys((prev) => new Set(prev).add(key));
        try {
            const existing = bookmarkLookup.get(key);
            if (existing) {
                await deleteBookmark(existing._id);
                setBookmarks((prev) => prev.filter((bookmark) => bookmark._id !== existing._id));
            } else {
                const payload = {
                    conversationId: currentConvoId,
                    messageId: message.messageId || null,
                    messageText: message.text,
                    messageSender: message.sender,
                    messageTimestamp: message.timestamp,
                    messageIndex,
                };
                const saved = await createBookmark(payload);
                setBookmarks((prev) => [saved, ...prev]);
            }
        } catch (error) {
            console.error("Bookmark toggle failed:", error);
            alert(error.message || "Failed to update bookmark.");
        } finally {
            setBookmarkBusyKeys((prev) => {
                const next = new Set(prev);
                next.delete(key);
                return next;
            });
        }
    }, [bookmarkLookup, currentConvoId]);

    return (
        <div className="flex flex-col flex-1 justify-between relative bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 w-full h-full overflow-hidden">
            {/* Background decoration */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-200/20 rounded-full blur-3xl"></div>
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-200/20 rounded-full blur-3xl"></div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-5 pointer-events-none">
                    {/* <img src={universityLogo} alt="University" className="w-96 h-auto" /> */}
                </div>
            </div>

            {/* Header section */}
            <div className="relative z-10 px-6 pt-6">
                {/* Conversation status */}
                {!isNewChat && currentConvoId && conversationStartTime ? (
                    <div className="text-center mb-6">
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full shadow-sm border border-emerald-100">
                            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                            <span className="text-emerald-700 font-medium text-sm">
                                Continuing conversation with Assistant
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                            Started on {new Date(conversationStartTime).toLocaleString()}
                        </p>
                        {modelInfo?.label && (
                            <p className="mt-2 text-[11px] text-emerald-600 font-semibold uppercase tracking-wide">
                                Model in use: {modelInfo.label}
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="text-center mb-6">
                        <div className="inline-flex items-center gap-3 px-6 py-3 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-100">
                            <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center">
                                <span className="text-white font-bold text-sm">F</span>
                            </div>
                            <div className="text-left">
                                <h2 className="font-semibold text-gray-800">Assistant</h2>
                                <p className="text-xs text-gray-500">Your AI Assistant</p>
                                {modelInfo?.label && (
                                    <p className="mt-1 text-[11px] text-emerald-600 font-semibold uppercase tracking-wide">
                                        Model in use: {modelInfo.label}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Chat window */}
            <div className="flex-1 relative z-10 min-h-0 overflow-hidden">
                <ChatWindow
                    messages={messages}
                    messagesEndRef={messagesEndRef}
                    onQuickPrompt={submitInput}
                    userTokenUsage={userTokenUsage}
                    conversationId={currentConvoId}
                    bookmarkLookup={bookmarkLookup}
                    onToggleBookmark={handleBookmarkToggle}
                    bookmarkBusyKeys={bookmarkBusyKeys}
                    activeBookmark={activeBookmark}
                />
            </div>

            {/* Input section */}
            <div className="relative z-10 pb-6">
                <InputChatBox
                    isLoading={isLoading}
                    submitInput={submitInput}
                />
            </div>
        </div>
    );
};

export default Chatbot;
