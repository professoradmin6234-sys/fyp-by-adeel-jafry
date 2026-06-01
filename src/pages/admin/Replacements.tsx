import { useEffect, useState } from "react";
import { Sparkles, UserCheck, Calendar, BookOpen, AlertCircle } from "lucide-react";
import { teacherService } from "../../services/teacherService";
import { leaveService } from "../../services/leaveService";
import { db } from "../../config/firebase";
import { collection, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import type { Teacher, Leave } from "../../types";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const DAYS_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface Slot {
  day: string;
  period: string;
  subject: string;
  class: string;
  ttId: string;
}

interface Suggestion {
  teacher: Teacher;
  score: number;
  matchType: "primary" | "secondary" | "other";
  weeklyLoad: number;
  freeSlots: number;
}

interface LeaveWithSlots extends Leave {
  affectedSlots: Slot[];
  suggestions: Record<string, Suggestion[]>;
}

export default function Replacements() {
  const [data, setData] = useState<LeaveWithSlots[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [assigned, setAssigned] = useState<Set<string>>(new Set());

  useEffect(() => {
    const load = async () => {
      const [teachers, leaves, ttSnap] = await Promise.all([
        teacherService.getAll(),
        leaveService.getAll(),
        getDocs(collection(db, "timetable")),
      ]);

      const timetables = ttSnap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      const today = new Date().toISOString().split("T")[0];
      const todayLeaves = leaves.filter((l) => {
        if (l.status !== "approved") return false;
        const start = l.startDate || "";
        const end = l.endDate || l.startDate || "";
        return start <= today && today <= end;
      });

      console.log("=== REPLACEMENT DEBUG ===");
      console.log("Today:", today);
      const todayDay = DAYS_NAMES[new Date().getDay()];
      console.log("TodayDay:", todayDay);
      console.log(
        "All leaves:",
        leaves.map((l) => ({
          id: l.id,
          status: l.status,
          start: l.startDate,
          end: l.endDate,
          teacher: l.teacherName,
        }))
      );
      console.log("Approved today leaves:", todayLeaves.map((l) => l.teacherName));
      console.log("Timetables count:", timetables.length);
      console.log(
        "Timetable schedule keys sample:",
        timetables[0]?.schedule ? Object.keys(timetables[0].schedule) : "none"
      );
      console.log(
        "Teachers count:",
        teachers.length,
        "Teachers subjects:",
        teachers.map((t) => ({ name: t.name, primary: t.primarySubject, secondary: t.secondarySubject }))
      );

      const busyMap: Record<string, string> = {};
      timetables.forEach((tt: any) => {
        Object.keys(tt.schedule || {}).forEach((storedDay) => {
          const normalizedDay = storedDay.charAt(0).toUpperCase() + storedDay.slice(1).toLowerCase();
          Object.keys(tt.schedule[storedDay] || {}).forEach((period) => {
            const slot = tt.schedule[storedDay][period];
            if (slot?.teacherId) {
              busyMap[`${slot.teacherId}-${normalizedDay}-${period}`] = tt.id;
              busyMap[`${slot.teacherId}-${storedDay}-${period}`] = tt.id;
            }
          });
        });
      });

      const onLeaveIds = new Set(todayLeaves.map((l) => l.teacherId));

      const result: LeaveWithSlots[] = await Promise.all(
        todayLeaves.map(async (leave) => {
          const affectedSlots: Slot[] = [];
          const todayDay = DAYS_NAMES[new Date().getDay()];

          timetables.forEach((tt: any) => {
            const scheduleDay = tt.schedule?.[todayDay]
              ? todayDay
              : Object.keys(tt.schedule || {}).find(
                  (k) => k.toLowerCase() === todayDay.toLowerCase()
                );
            if (!scheduleDay) return;

            Object.keys(tt.schedule[scheduleDay] || {}).forEach((period) => {
              const slot = tt.schedule[scheduleDay][period];
              if (slot?.teacherId === leave.teacherId) {
                affectedSlots.push({
                  day: todayDay,
                  period,
                  subject: slot.subjectId || slot.subject || "",
                  class: tt.className,
                  ttId: tt.id,
                });
              }
            });
          });

          const suggestions: Record<string, Suggestion[]> = {};
          for (const slot of affectedSlots) {
            const slotKey = `${slot.day}-${slot.period}`;
            const candidates = teachers.filter((t) => {
              if (t.id === leave.teacherId) return false;
              if (!t.isActive) return false;
              if (onLeaveIds.has(t.id)) return false;
              if (busyMap[`${t.id}-${slot.day}-${slot.period}`]) return false;
              return true;
            });

            suggestions[slotKey] = candidates
              .map((t) => {
                let score = 0;
                let matchType: "primary" | "secondary" | "other" = "other";
                let weeklyLoad = 0;

                const subjectLower = (slot.subject || "").toLowerCase().trim();
                const primaryLower = (t.primarySubject || "").toLowerCase().trim();
                const secondaryLower = (t.secondarySubject || "").toLowerCase().trim();

                const primaryMatch =
                  (primaryLower === subjectLower && primaryLower.length > 0) ||
                  (primaryLower.includes(subjectLower) && subjectLower.length > 0) ||
                  (subjectLower.includes(primaryLower) && primaryLower.length > 0);
                const secondaryMatch =
                  (secondaryLower === subjectLower && secondaryLower.length > 0) ||
                  (secondaryLower.includes(subjectLower) && subjectLower.length > 0) ||
                  (subjectLower.includes(secondaryLower) && secondaryLower.length > 0);

                if (primaryMatch) {
                  score += 50;
                  matchType = "primary";
                } else if (secondaryMatch) {
                  score += 30;
                  matchType = "secondary";
                } else {
                  score += 5;
                }

                timetables.forEach((tt: any) => {
                  DAYS.forEach((day) => {
                    Object.values(tt.schedule?.[day] || {}).forEach((s: any) => {
                      if (s?.teacherId === t.id) weeklyLoad++;
                    });
                  });
                });
                score += Math.max(0, 25 - weeklyLoad);

                const busyToday = Object.keys(busyMap).filter((k) => k.startsWith(`${t.id}-${slot.day}`)).length;
                const freeSlots = 8 - busyToday;
                score += freeSlots * 2;

                return { teacher: t, score, matchType, weeklyLoad, freeSlots };
              })
              .filter((s) => s.score > 5)
              .sort((a, b) => b.score - a.score)
              .slice(0, 3);
          }

          return { ...leave, affectedSlots, suggestions };
        })
      );

      setData(result);
      setLoading(false);
    };
    load();
  }, []);

  const handleAssign = async (leave: LeaveWithSlots, slot: Slot, teacher: Teacher) => {
    const key = `${leave.id}-${slot.day}-${slot.period}`;
    setAssigning(key);
    await addDoc(collection(db, "replacements"), {
      leaveId: leave.id,
      absentTeacherId: leave.teacherId,
      absentTeacherName: leave.teacherName,
      replacementTeacherId: teacher.id,
      replacementTeacherName: teacher.name,
      timetableId: slot.ttId,
      date: new Date().toISOString().split("T")[0],
      day: slot.day,
      period: slot.period,
      subject: slot.subject,
      class: slot.class,
      status: "assigned",
      aiSuggested: true,
      createdAt: serverTimestamp(),
    });
    setAssigned((prev) => new Set([...prev, key]));
    setAssigning(null);
  };

  if (loading)
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="card bg-gradient-to-r from-emerald-700 to-emerald-500 border-0">
        <div className="flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-amber-300 flex-shrink-0" />
          <div>
            <p className="text-white font-semibold">AI-Powered Replacement Engine</p>
            <p className="text-emerald-100 text-sm">
              Suggestions ranked by: subject match → availability → weekly load
            </p>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="card text-center py-16">
          <UserCheck className="w-14 h-14 text-emerald-200 mx-auto mb-4" />
          <p className="text-gray-600 font-semibold text-lg">All Teachers Present Today</p>
          <p className="text-gray-400 text-sm mt-1">No replacements needed. Great attendance!</p>
        </div>
      ) : (
        data.map((leave) => (
          <div key={leave.id} className="card space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <span className="text-red-600 font-bold text-lg">{leave.teacherName[0]}</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-gray-800">{leave.teacherName}</p>
                  <span className="badge-rejected">On Leave</span>
                </div>
                <p className="text-sm text-gray-500">{leave.startDate} → {leave.endDate}</p>
                <p className="text-xs text-gray-400 mt-0.5">{leave.reason}</p>
              </div>
            </div>

            {leave.affectedSlots.length === 0 ? (
              <div className="text-center py-6 text-gray-400 text-sm">
                <Calendar className="w-8 h-8 mx-auto mb-2 text-gray-200" />
                No classes scheduled for this teacher today
              </div>
            ) : (
              leave.affectedSlots.map((slot) => {
                const slotKey = `${slot.day}-${slot.period}`;
                const assignKey = `${leave.id}-${slot.day}-${slot.period}`;
                const isAssigned = assigned.has(assignKey);
                const suggestions = leave.suggestions[slotKey] || [];

                return (
                  <div key={slotKey} className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 bg-emerald-600 text-white rounded-lg flex items-center justify-center text-xs font-bold">
                          {slot.period}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">Period {slot.period} — {slot.day}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <BookOpen className="w-3 h-3" /> {slot.subject}
                            </span>
                            <span className="text-gray-300">·</span>
                            <span className="text-xs text-gray-500">{slot.class}</span>
                          </div>
                        </div>
                      </div>
                      {isAssigned && (
                        <span className="ml-auto badge-approved flex items-center gap-1">
                          <UserCheck className="w-3 h-3" /> Assigned
                        </span>
                      )}
                    </div>

                    {isAssigned ? null : suggestions.length === 0 ? (
                      <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 rounded-lg p-3">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        No available teachers for this slot — all qualified teachers are busy
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" /> AI Suggestions
                        </p>
                        {suggestions.map((s, i) => (
                          <div key={s.teacher.id} className="flex items-center justify-between bg-white rounded-lg p-3 border border-emerald-100">
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 ${
                                  i === 0
                                    ? "bg-amber-400 text-white"
                                    : i === 1
                                    ? "bg-gray-300 text-gray-700"
                                    : "bg-orange-200 text-orange-700"
                                }`}
                              >
                                {i + 1}
                              </span>
                              <div>
                                <p className="text-sm font-semibold text-gray-800">{s.teacher.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span
                                    className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                                      s.matchType === "primary"
                                        ? "bg-emerald-100 text-emerald-700"
                                        : s.matchType === "secondary"
                                        ? "bg-amber-100 text-amber-700"
                                        : "bg-gray-100 text-gray-600"
                                    }`}
                                  >
                                    {s.matchType === "primary"
                                      ? "✓ Primary Subject"
                                      : s.matchType === "secondary"
                                      ? "◎ Secondary Subject"
                                      : "Other"}
                                  </span>
                                  <span className="text-xs text-gray-400">
                                    {s.freeSlots} free periods · load: {s.weeklyLoad}/wk
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
                                Score {s.score}
                              </span>
                              <button
                                onClick={() => handleAssign(leave, slot, s.teacher)}
                                disabled={assigning === assignKey}
                                className="btn-primary text-xs px-3 py-1.5"
                              >
                                {assigning === assignKey ? (
                                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  "Assign"
                                )}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ))
      )}
    </div>
  );
}
