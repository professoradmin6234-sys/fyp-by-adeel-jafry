import { useEffect, useState } from "react";
import { Calendar } from "lucide-react";
import { db } from "../../config/firebase";
import { collection, getDocs } from "firebase/firestore";
import { useAuthStore } from "../../store/authStore";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const PERIODS = ["1", "2", "3", "4", "5", "6", "7", "8"];

export default function TeacherTimetable() {
  const { user } = useAuthStore();
  const [mySlots, setMySlots] = useState<
    { day: string; period: string; class: string; subject: string }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user?.teacherId) {
        setLoading(false);
        return;
      }

      const [ttSnap, subSnap] = await Promise.all([
        getDocs(collection(db, "timetable")),
        getDocs(collection(db, "subjects")),
      ]);

      const subjects = Object.fromEntries(
        subSnap.docs.map((d) => [d.id, d.data().name] as [string, string])
      );

      const slots: { day: string; period: string; class: string; subject: string }[] = [];
      ttSnap.docs.forEach((d) => {
        const tt = d.data() as { className: string; schedule?: Record<string, Record<string, any>> };
        DAYS.forEach((day) => {
          PERIODS.forEach((period) => {
            const slot = tt.schedule?.[day]?.[period];
            if (slot?.teacherId === user.teacherId) {
              slots.push({
                day,
                period,
                class: tt.className,
                subject: subjects[slot.subjectId] || slot.subjectId || "—",
              });
            }
          });
        });
      });

      setMySlots(slots);
      setLoading(false);
    };

    load();
  }, [user]);

  const getSlot = (day: string, period: string) =>
    mySlots.find((s) => s.day === day && s.period === period);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="card bg-gradient-to-r from-emerald-600 to-emerald-500 border-0">
        <div className="flex items-center gap-3">
          <Calendar className="w-6 h-6 text-amber-300" />
          <div>
            <p className="text-white font-semibold">My Weekly Timetable</p>
            <p className="text-emerald-100 text-sm">{mySlots.length} periods assigned this week</p>
          </div>
        </div>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase w-20">Period</th>
              {DAYS.map((day) => (
                <th key={day} className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERIODS.map((period) => (
              <tr key={period} className="border-t border-gray-50">
                <td className="px-4 py-3">
                  <span className="w-7 h-7 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center text-xs font-bold">
                    {period}
                  </span>
                </td>
                {DAYS.map((day) => {
                  const slot = getSlot(day, period);
                  return (
                    <td key={day} className="px-3 py-2">
                      {slot ? (
                        <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-2">
                          <p className="text-xs font-semibold text-emerald-800">{slot.subject}</p>
                          <p className="text-xs text-emerald-600">{slot.class}</p>
                        </div>
                      ) : (
                        <div className="h-12 rounded-lg bg-gray-50 border border-dashed border-gray-100 flex items-center justify-center">
                          <span className="text-xs text-gray-200">Free</span>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {mySlots.length === 0 && (
        <div className="card text-center py-12">
          <Calendar className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">No classes assigned yet</p>
          <p className="text-gray-300 text-sm">Contact admin to assign your timetable</p>
        </div>
      )}
    </div>
  );
}
