import { useEffect, useState } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { leaveService } from "../../services/leaveService";
import { useAuthStore } from "../../store/authStore";
import type { Leave } from "../../types";

export default function LeaveRequests() {
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const { user } = useAuthStore();

  const load = () => leaveService.getAll().then(setLeaves).finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const handle = async (id: string, action: "approve" | "reject") => {
    if (action === "approve") await leaveService.approve(id, user?.name || "Admin");
    else await leaveService.reject(id, user?.name || "Admin");
    load();
  };

  const filtered = filter === "all" ? leaves : leaves.filter((l) => l.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {(["all", "pending", "approved", "rejected"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
              filter === f
                ? "bg-emerald-600 text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((l) => (
            <div key={l.id} className="card flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">{l.teacherName[0]}</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-800">{l.teacherName}</p>
                  <p className="text-sm text-gray-500">
                    {l.startDate} → {l.endDate}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{l.reason}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                {l.status === "pending" ? (
                  <>
                    <button
                      onClick={() => handle(l.id, "approve")}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-sm font-medium transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" /> Approve
                    </button>
                    <button
                      onClick={() => handle(l.id, "reject")}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors"
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </>
                ) : (
                  <span
                    className={
                      l.status === "approved"
                        ? "badge-approved"
                        : l.status === "rejected"
                          ? "badge-rejected"
                          : "badge-pending"
                    }
                  >
                    {l.status}
                  </span>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div className="text-center py-12 text-gray-400 text-sm">No leave requests found</div>}
        </div>
      )}
    </div>
  );
}
