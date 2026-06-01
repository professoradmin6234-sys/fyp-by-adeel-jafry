import { useEffect, useState } from "react";
import { FileText, Download, Users, ClipboardList, TrendingUp } from "lucide-react";
import { teacherService } from "../../services/teacherService";
import { leaveService } from "../../services/leaveService";
import { reportService, type TeacherLeaveSummary, type MonthlyLeaveTrend } from "../../services/reportService";
import type { Teacher, Leave } from "../../types";

export default function Reports() {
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

  const leaveByTeacher: TeacherLeaveSummary[] = reportService.buildLeaveSummaryByTeacher(teachers, leaves);

  const monthlyLeaves: MonthlyLeaveTrend[] = reportService.buildMonthlyLeaveTrend(leaves);

  const stats = [
    {
      label: "Total Teachers",
      value: teachers.length,
      icon: Users,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Total Leave Requests",
      value: leaves.length,
      icon: ClipboardList,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      label: "Approved Leaves",
      value: leaves.filter((l) => l.status === "approved").length,
      icon: TrendingUp,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Pending Reviews",
      value: leaves.filter((l) => l.status === "pending").length,
      icon: FileText,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="card">
            <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-gray-800">Leave Summary by Teacher</h2>
          <button
            onClick={() => reportService.downloadCSV(leaveByTeacher, "leave-report")}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg font-medium transition-colors"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 rounded-lg">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Teacher</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Subject</th>
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Total</th>
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Approved</th>
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Pending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {leaveByTeacher.map((row) => (
                <tr key={row.email} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-lg flex items-center justify-center">
                        <span className="text-white text-xs font-bold">{row.name[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{row.name}</p>
                        <p className="text-xs text-gray-400">{row.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge-approved">{row.primarySubject}</span>
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-gray-700">{row.totalLeaves}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="badge-approved">{row.approvedLeaves}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="badge-pending">{row.pendingLeaves}</span>
                  </td>
                </tr>
              ))}
              {leaveByTeacher.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-400 text-sm">
                    No data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {monthlyLeaves.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-5">Monthly Leave Trend</h2>
          <div className="flex items-end gap-2 h-32">
            {monthlyLeaves.map(({ month, count }) => {
              const max = Math.max(...monthlyLeaves.map((m) => m.count));
              const height = max > 0 ? Math.round((count / max) * 100) : 0;
              return (
                <div key={month} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-semibold text-gray-600">{count}</span>
                  <div
                    className="w-full bg-emerald-500 rounded-t-md transition-all hover:bg-emerald-600"
                    style={{ height: `${height}%`, minHeight: "4px" }}
                  />
                  <span className="text-xs text-gray-400 truncate w-full text-center">{month.slice(0, 3)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
