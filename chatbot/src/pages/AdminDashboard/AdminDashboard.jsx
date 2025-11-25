import { useContext } from "react";
import { AuthContext } from "../../features/auth/context/AuthContext";

const MetricCard = ({ title, value, description }) => (
  <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 flex flex-col gap-2">
    <p className="text-sm text-gray-500 uppercase tracking-wide">{title}</p>
    <p className="text-3xl font-semibold text-emerald-600">{value}</p>
    <p className="text-xs text-gray-400">{description}</p>
  </div>
);

const QuickAction = ({ label, description, onClick }) => (
  <button
    onClick={onClick}
    className="w-full md:w-auto bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-4 rounded-xl shadow hover:shadow-lg transition flex flex-col items-start gap-1"
  >
    <span className="font-semibold">{label}</span>
    <span className="text-sm opacity-80">{description}</span>
  </button>
);

const AdminDashboard = () => {
  const { user, isAdmin } = useContext(AuthContext);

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

  return (
    <div className="px-6 py-10 space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Welcome back, {user?.name || "Admin"} 👋</h1>
        <p className="text-sm text-gray-500 mt-2">
          Monitor chatbot performance, review student activity, and manage system tools from here.
        </p>
      </div>

      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Active Students" value="—" description="Unique students chatting in the last 24 hours" />
        <MetricCard title="Avg. Response Time" value="—" description="Median model response time (last hour)" />
        <MetricCard title="Cache Hit Rate" value="—" description="Requests served from cache vs fresh fetch" />
        <MetricCard title="API Health" value="Healthy" description="Status of MCP & student data services" />
      </section>

      <section className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-800">Quick Actions</h2>
        <div className="flex flex-col md:flex-row gap-4">
          <QuickAction
            label="Refresh Student Data"
            description="Manually invalidate cache for a specific student"
            onClick={() => alert("TODO: Open student refresh dialog")}
          />
          <QuickAction
            label="Clear All Cache"
            description="Force the chatbot to refetch student data on next request"
            onClick={() => alert("TODO: Hook to /api/admin/cache/students/clear")}
          />
          <QuickAction
            label="Download Recent Chats"
            description="Export recent conversations for review"
            onClick={() => alert("TODO: Implement export flow")}
          />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Latest Activity</h3>
          <p className="text-sm text-gray-500">Student conversations, feedback, and escalations will appear here.</p>
          <div className="mt-4 h-40 bg-gray-50 border border-dashed border-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-400">
            Activity stream coming soon
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">System Alerts</h3>
          <p className="text-sm text-gray-500">Monitor API errors, outages, and scheduled maintenance.</p>
          <div className="mt-4 h-40 bg-gray-50 border border-dashed border-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-400">
            No alerts detected
          </div>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;

