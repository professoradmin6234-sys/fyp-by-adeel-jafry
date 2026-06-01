import { useEffect, useState } from "react";
import { ClipboardList, CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { leaveService } from "../../services/leaveService";
import { useAuthStore } from "../../store/authStore";
import type { Leave } from "../../types";

export default function TeacherDashboard() {
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user } = useAuthStore();

  useEffect(() => {
    const load = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      const id = user.teacherId || user.uid;
      try {
        const data = await leaveService.getByTeacher(id);
        setLeaves(data);
        setError("");
      } catch (e: any) {
        setError("Unable to load teacher leaves, showing cached data.");
        const all = await leaveService.getAll();
        setLeaves(all.filter((l) => l.teacherId === id));
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const stats = [
    { label: "Total Applied", value: leaves.length, icon: ClipboardList, color: "bg-blue-100 text-blue-700" },
    { label: "Approved", value: leaves.filter((l) => l.status === "approved").length, icon: CheckCircle, color: "bg-emerald-100 text-emerald-700" },
    { label: "Pending", value: leaves.filter((l) => l.status === "pending").length, icon: Clock, color: "bg-amber-100 text-amber-700" },
    { label: "Rejected", value: leaves.filter((l) => l.status === "rejected").length, icon: XCircle, color: "bg-red-100 text-red-700" },
  ];

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card bg-gradient-to-r from-emerald-700 to-emerald-500 border-0">
        <p className="text-white font-semibold text-lg">Welcome, {user?.name}! 👋</p>
        <p className="text-emerald-100 text-sm mt-1">
          {user?.teacherId ? "Your account is linked." : "⚠️ Account not linked to teacher profile yet."}
        </p>
      </div>

      {error && (
        <div className="card border border-amber-200 bg-amber-50 text-amber-800 p-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card text-center">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2 ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Recent Leave Requests</h2>
          <Link to="/teacher/leaves" className="text-xs text-emerald-600 hover:underline font-medium">
            View all →
          </Link>
        </div>
        {leaves.length === 0 ? (
          <div className="text-center py-8">
            <ClipboardList className="w-10 h-10 text-gray-200 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No leave requests yet</p>
            <Link to="/teacher/leaves" className="btn-primary inline-flex mt-3 text-sm">
              Apply for Leave
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {leaves.slice(0, 5).map((l) => (
              <div key={l.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-gray-800">{l.startDate} → {l.endDate}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{l.reason}</p>
                  <p className="text-xs text-gray-300">Applied: {new Date(l.appliedAt).toLocaleDateString()}</p>
                </div>
                <span className={
                  l.status === "approved" ? "badge-approved" :
                  l.status === "rejected" ? "badge-rejected" : "badge-pending"
                }>
                  {l.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
