import { useEffect, useState, type FormEvent } from "react";
import { Plus, X, ClipboardList, CheckCircle } from "lucide-react";
import { leaveService } from "../../services/leaveService";
import { useAuthStore } from "../../store/authStore";
import type { Leave } from "../../types";

export default function TeacherLeaves() {
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ startDate: "", endDate: "", reason: "" });
  const { user } = useAuthStore();

  const load = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const id = user.teacherId || user.uid;
    try {
      const data = await leaveService.getByTeacher(id);
      setLeaves(data);
    } catch {
      const all = await leaveService.getAll();
      setLeaves(all.filter((l) => l.teacherId === id));
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const teacherId = user.teacherId || user.uid;
    setSubmitting(true);
    try {
      await leaveService.apply({
        teacherId,
        teacherName: user.name,
        startDate: form.startDate,
        endDate: form.endDate || form.startDate,
        reason: form.reason,
      });
      setSuccess("Leave request submitted successfully!");
      setShowForm(false);
      setForm({ startDate: "", endDate: "", reason: "" });
      setTimeout(() => setSuccess(""), 3000);
      await load();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-5">
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3 rounded-xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4 flex-shrink-0" /> {success}
        </div>
      )}

      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)} className="btn-primary" disabled={!user?.teacherId && !user?.uid}>
          <Plus className="w-4 h-4" /> Apply for Leave
        </button>
      </div>

      {!user?.teacherId && (
        <div className="card text-sm text-amber-700 bg-amber-50 border-amber-100">
          Your account is not linked to a teacher profile yet. Ask the admin to add your teacher record first.
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-gray-800">Apply for Leave</h2>
              <button onClick={() => setShowForm(false)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Start Date</label>
                <input
                  className="input"
                  type="date"
                  min={today}
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">End Date</label>
                <input
                  className="input"
                  type="date"
                  min={form.startDate || today}
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
                <p className="text-xs text-gray-400 mt-1">Leave blank for single day leave</p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Reason</label>
                <textarea
                  className="input resize-none"
                  rows={3}
                  placeholder="Reason for leave..."
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  required
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowForm(false)} className="btn-outline flex-1">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center">
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...
                    </>
                  ) : (
                    "Submit Request"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {leaves.length === 0 ? (
            <div className="card text-center py-16">
              <ClipboardList className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-medium">No leave requests yet</p>
              <p className="text-gray-300 text-sm">Click "Apply for Leave" to submit your first request</p>
            </div>
          ) : (
            leaves.map((l) => (
              <div key={l.id} className="card flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-gray-800">
                      {l.startDate}
                      {l.endDate && l.endDate !== l.startDate ? ` → ${l.endDate}` : ""}
                    </p>
                  </div>
                  <p className="text-sm text-gray-500 truncate">{l.reason}</p>
                  <p className="text-xs text-gray-300 mt-1">
                    Applied: {new Date(l.appliedAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                  {l.reviewedAt && (
                    <p className="text-xs text-gray-400">Reviewed by: {l.reviewedBy}</p>
                  )}
                </div>
                <span className={`flex-shrink-0 ${
                  l.status === "approved" ? "badge-approved" :
                  l.status === "rejected" ? "badge-rejected" : "badge-pending"
                }`}>
                  {l.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
