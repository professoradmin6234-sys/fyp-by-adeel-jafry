import { useEffect, useState } from "react";
import { Users, ClipboardList, TrendingUp, AlertCircle } from "lucide-react";
import { teacherService } from "../../services/teacherService";
import { leaveService } from "../../services/leaveService";
import type { Teacher, Leave } from "../../types";

export default function AdminDashboard() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([teacherService.getAll(), leaveService.getAll()])
      .then(([t, l]) => {
        setTeachers(t);
        setLeaves(l);
      })
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toISOString().split("T")[0];
  const pending = leaves.filter((l) => l.status === "pending");
  const todayLeaves = leaves.filter((l) => {
    if (l.status !== "approved") return false;
    const start = l.startDate || "";
    const end = l.endDate || l.startDate || "";
    return start <= today && today <= end;
  });

  const stats = [
    {
      label: "Total Teachers",
      value: teachers.length,
      icon: Users,
      color: "bg-emerald-100 text-emerald-700",
      trend: "Active staff",
    },
    {
      label: "On Leave Today",
      value: todayLeaves.length,
      icon: AlertCircle,
      color: "bg-amber-100 text-amber-700",
      trend: "Need replacements",
    },
    {
      label: "Pending Requests",
      value: pending.length,
      icon: ClipboardList,
      color: "bg-blue-100 text-blue-700",
      trend: "Awaiting review",
    },
    {
      label: "Available Teachers",
      value: teachers.length - todayLeaves.length,
      icon: TrendingUp,
      color: "bg-green-100 text-green-700",
      trend: "Ready to teach",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color, trend }) => (
          <div key={label} className="card">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-2xl font-bold text-gray-800">{value}</span>
            </div>
            <p className="text-sm font-medium text-gray-700">{label}</p>
            <p className="text-xs text-gray-400 mt-0.5">{trend}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-emerald-600" /> Pending Leave Requests
          </h2>
          {pending.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No pending requests</p>
          ) : (
            <div className="space-y-3">
              {pending.slice(0, 5).map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-100"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">{l.teacherName}</p>
                    <p className="text-xs text-gray-500">
                      {l.startDate} → {l.endDate}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{l.reason}</p>
                  </div>
                  <span className="badge-pending">Pending</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" /> Teachers On Leave Today
          </h2>
          {todayLeaves.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">All teachers present today</p>
          ) : (
            <div className="space-y-3">
              {todayLeaves.map((l) => (
                <div key={l.id} className="flex items-center gap-3 p-3 bg-red-50 rounded-lg border border-red-100">
                  <div className="w-8 h-8 bg-red-200 rounded-full flex items-center justify-center">
                    <span className="text-red-700 text-xs font-bold">{l.teacherName[0]}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{l.teacherName}</p>
                    <p className="text-xs text-gray-500">
                      {l.startDate} → {l.endDate}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
