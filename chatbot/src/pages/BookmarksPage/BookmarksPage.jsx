import { useState, useEffect, useMemo } from "react";
import { AiOutlineSearch } from "react-icons/ai";
import { useNavigate } from "react-router-dom";
import { fetchBookmarks, deleteBookmark } from "../../features/bookmarks/services/bookmarkService";

const BookmarksPage = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const data = await fetchBookmarks();
        setBookmarks(data);
        setError(null);
      } catch (err) {
        console.error("Failed to load bookmarks:", err);
        setError(err.message || "Failed to load bookmarks.");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const filteredBookmarks = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return bookmarks;
    return bookmarks.filter(
      (bookmark) =>
        bookmark.messageText?.toLowerCase().includes(term) ||
        bookmark.messageSender?.toLowerCase().includes(term)
    );
  }, [bookmarks, searchTerm]);

  const renderSummary = (bookmark) => {
    if (bookmark.summary) return bookmark.summary;
    if (!bookmark.messageText) return 'Saved message';
    const trimmed = bookmark.messageText.replace(/\s+/g, ' ').trim();
    if (trimmed.length <= 160) return trimmed;
    return `${trimmed.slice(0, 160)}…`;
  };

  const handleOpenBookmark = (bookmark) => {
    if (!bookmark?.conversationId) return;
    navigate(`/chatbot?convoId=${bookmark.conversationId}&bookmarkId=${bookmark._id}`);
  };

  const handleDeleteBookmark = async (bookmarkId) => {
    try {
      await deleteBookmark(bookmarkId);
      setBookmarks((prev) => prev.filter((bookmark) => bookmark._id !== bookmarkId));
    } catch (err) {
      console.error("Failed to delete bookmark:", err);
      alert(err.message || "Unable to delete bookmark.");
    }
  };

  return (
    <div className="flex flex-col h-full bg-transparent overflow-hidden">
      <div className="flex-shrink-0 p-6 bg-white/80 backdrop-blur-sm shadow-sm border-b border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Bookmarks</h1>
            <p className="text-sm text-gray-600 mt-1">
              {filteredBookmarks.length} bookmark{filteredBookmarks.length !== 1 ? "s" : ""} found
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <input
            type="text"
            placeholder="Search bookmarks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-4 pr-12 py-3 bg-gray-50/50 border border-gray-200/50 rounded-xl focus:outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100 focus:bg-white transition-all duration-300 placeholder-gray-400"
          />
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
            {searchTerm && (
              <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full font-medium">
                {filteredBookmarks.length}
              </span>
            )}
            <AiOutlineSearch className="h-5 w-5 text-gray-400" />
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="h-full overflow-y-auto py-6 px-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
          <div className="max-w-4xl mx-auto space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="inline-flex items-center gap-3 px-6 py-3 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-100">
                  <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-gray-600 font-medium">Loading bookmarks...</span>
                </div>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="bg-red-50 border border-red-100 rounded-2xl p-6 max-w-md">
                  <h3 className="text-lg font-semibold text-red-600">Unable to load bookmarks</h3>
                  <p className="text-red-500 mt-2 text-sm">{error}</p>
                </div>
              </div>
            ) : filteredBookmarks.length > 0 ? (
              filteredBookmarks.map((bookmark, index) => (
                <div
                  key={bookmark._id}
                  className="bg-white/90 border border-gray-100 rounded-2xl shadow-sm p-5 hover:shadow-lg transition-all duration-300 opacity-0 animate-fade-in-up"
                  style={{
                    animationDelay: `${index * 75}ms`,
                    animationFillMode: "forwards",
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-800">
                        {bookmark.messageSender === "user" ? "You" : "Assistant"}
                      </h2>
                      <p className="text-xs uppercase tracking-wide text-gray-400 mt-1">Summary</p>
                      <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap italic">
                        {renderSummary(bookmark)}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        className="text-sm text-emerald-600 font-semibold hover:text-emerald-700"
                        onClick={() => handleOpenBookmark(bookmark)}
                      >
                        Open
                      </button>
                      <button
                        className="text-xs text-gray-400 hover:text-red-500"
                        onClick={() => handleDeleteBookmark(bookmark._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-gray-500">
                    <span className="px-3 py-1 bg-gray-50 rounded-full border border-gray-100">
                      {new Date(bookmark.savedAt).toLocaleString()}
                    </span>
                    {bookmark.messageTimestamp && (
                      <span className="px-3 py-1 bg-gray-50 rounded-full border border-gray-100">
                        Message: {new Date(bookmark.messageTimestamp).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-lg border border-gray-100 max-w-md">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AiOutlineSearch className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-700 mb-2">
                    {searchTerm ? "No bookmarks found" : "No bookmarks yet"}
                  </h3>
                  <p className="text-gray-500">
                    {searchTerm
                      ? "Try a different search term."
                      : "Save important conversations or links to see them here."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookmarksPage;

