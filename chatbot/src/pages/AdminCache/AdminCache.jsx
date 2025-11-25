import { useState, useContext } from "react";
import { AuthContext } from "../../features/auth/context/AuthContext";

const AdminCache = () => {
  const { isAdmin } = useContext(AuthContext);
  const [userId, setUserId] = useState("");
  const [status, setStatus] = useState(null);

  if (!isAdmin) {
    return (
      <div className="px-6 py-10">
        <div className="bg-white border border-amber-200 rounded-xl p-6 shadow-sm max-w-2xl">
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Admin Access Required</h2>
          <p className="text-sm text-gray-600">
            This area is for authorized administrators only. Please contact the system administrator if you
            believe you should have access.
          </p>
        </div>
      </div>
    );
  }

  const handleInvalidate = async (e) => {
    e.preventDefault();
    if (!userId.trim()) return;

    try {
      setStatus("Processing…");
      const response = await fetch(`/api/admin/cache/students/${userId}/refresh`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || "Failed to refresh student cache");
      }

      setStatus(`✅ Cache cleared for student ${userId}`);
      setUserId("");
    } catch (error) {
      setStatus(`❌ ${error.message}`);
    }
  };

  const handleClearAll = async () => {
    try {
      setStatus("Clearing all cached entries…");
      const response = await fetch(`/api/admin/cache/students/clear`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || "Failed to clear cache");
      }

      setStatus("✅ All student cache entries cleared");
    } catch (error) {
      setStatus(`❌ ${error.message}`);
    }
  };

  return (
    <div className="px-6 py-10 space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Cache Control</h1>
        <p className="text-sm text-gray-500 mt-2">
          Use these tools to manually refresh student data used by the chatbot. Cached data expires automatically after
          a few minutes, but you can force a refresh when records change.
        </p>
      </div>

      <form
        onSubmit={handleInvalidate}
        className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 flex flex-col gap-4"
      >
        <div>
          <label htmlFor="userId" className="block text-sm font-medium text-gray-700">
            Student User ID or Mongo ObjectId
          </label>
          <input
            id="userId"
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="e.g. 686caedf44f10940597a6748"
            className="mt-2 w-full border border-gray-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 transition"
            required
          />
          <p className="text-xs text-gray-400 mt-2">
            The chatbot uses the MongoDB user ID for caching. Paste it here to invalidate one student’s cache entry.
          </p>
        </div>
        <button
          type="submit"
          className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 rounded-xl shadow hover:shadow-lg transition w-full md:w-auto"
        >
          Refresh Student Cache
        </button>
      </form>

      <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800">Clear All Cache Entries</h2>
        <p className="text-sm text-gray-500 mt-2">
          This forces every student request to fetch fresh data on the next message. Use sparingly—this increases load
          on the external APIs.
        </p>
        <button
          onClick={handleClearAll}
          className="mt-4 bg-white border border-rose-300 text-rose-500 px-6 py-3 rounded-xl shadow hover:bg-rose-50 transition"
        >
          Clear All Cached Students
        </button>
      </div>

      {status && (
        <div
          className={`px-4 py-3 rounded-xl border ${
            status.startsWith("✅")
              ? "bg-emerald-50 border-emerald-200 text-emerald-600"
              : status.startsWith("❌")
              ? "bg-rose-50 border-rose-200 text-rose-500"
              : "bg-amber-50 border-amber-200 text-amber-600"
          }`}
        >
          {status}
        </div>
      )}
    </div>
  );
};

export default AdminCache;

