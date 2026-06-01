import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus, Trash2, Sparkles, FileSpreadsheet, Upload, X, CheckCircle } from "lucide-react";
import { seedTimetable } from "../../utils/seedTimetable";
import { timetableService } from "../../services/timetableService";
import { teacherService } from "../../services/teacherService";
import { subjectService } from "../../services/subjectService";
import { db } from "../../config/firebase";
import { collection, addDoc, deleteDoc, doc, getDocs, serverTimestamp } from "firebase/firestore";
import * as XLSX from "xlsx";
import type { Timetable, TimetableSlot, Teacher, Subject } from "../../types";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const PERIODS = ["1", "2", "3", "4", "5", "6", "7", "8"];

type TimetableDoc = Omit<Timetable, "schedule"> & {
  schedule?: Record<string, Record<string, TimetableSlot>>;
};

export default function Timetable() {
  const [timetables, setTimetables] = useState<TimetableDoc[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherNames, setTeacherNames] = useState<Record<string, string>>({});
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectNames, setSubjectNames] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<TimetableDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [newClass, setNewClass] = useState("");
  const [showAddClass, setShowAddClass] = useState(false);
  const [editingSlot, setEditingSlot] = useState<{ day: string; period: string } | null>(null);
  const [slotForm, setSlotForm] = useState({ teacherId: "", subjectId: "" });
  const [seeding, setSeeding] = useState(false);
  const [showBulkTT, setShowBulkTT] = useState(false);
  const [ttBulkPreview, setTtBulkPreview] = useState<any[]>([]);
  const [ttBulkUploading, setTtBulkUploading] = useState(false);
  const [ttBulkDone, setTtBulkDone] = useState(false);
  const ttFileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const [ttDocs, teacherList, subjectList] = await Promise.all([
      timetableService.getAll(),
      teacherService.getAll(),
      subjectService.getAll(),
    ]);

    const tts = ttDocs.map((tt) => ({ ...tt, schedule: tt.schedule || {} }));
    setTimetables(tts);
    setTeachers(teacherList);
    setSubjects(subjectList);
    setTeacherNames(teacherService.buildNameMap(teacherList));
    setSubjectNames(subjectService.buildNameMap(subjectList));
    setSelected((prev) => {
      if (prev) return tts.find((item) => item.id === prev.id) || prev;
      return tts[0] || null;
    });
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSeed = async () => {
    if (!confirm("This will delete all existing timetables and create new ones. Continue?")) return;
    setSeeding(true);
    await seedTimetable();
    setSeeding(false);
    load();
  };

  const handleTTFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target?.result, { type: "binary" });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]) as any[];
      setTtBulkPreview(rows);
    };
    reader.readAsBinaryString(file);
  };

  const handleTTBulkUpload = async () => {
    setTtBulkUploading(true);

    const tSnap = await getDocs(collection(db, "teachers"));
    const teacherMap: Record<string, string> = {};
    tSnap.docs.forEach((d) => {
      const data = d.data() as any;
      if (data.email) teacherMap[data.email.toLowerCase()] = d.id;
    });

    const classMap: Record<string, any> = {};
    for (const row of ttBulkPreview) {
      const className = row.className || row.class || row.Class || "";
      const day = row.day || row.Day || "";
      const period = String(row.period || row.Period || "");
      const teacherEmail = (row.teacherEmail || row.email || row.Email || "").toLowerCase();
      const subject = row.subject || row.Subject || "";
      const teacherId = teacherMap[teacherEmail] || "";

      if (!className || !day || !period || !teacherId || !subject) continue;
      if (!classMap[className]) classMap[className] = { className, schedule: {} };
      if (!classMap[className].schedule[day]) classMap[className].schedule[day] = {};
      classMap[className].schedule[day][period] = {
        teacherId,
        subjectId: subject,
        class: className,
      };
    }

    const existingSnap = await getDocs(collection(db, "timetable"));
    for (const d of existingSnap.docs) {
      const data = d.data() as any;
      if (data.className && classMap[data.className]) {
        await deleteDoc(doc(db, "timetable", d.id));
      }
    }

    for (const cls of Object.values(classMap)) {
      await addDoc(collection(db, "timetable"), {
        ...cls,
        academicYear: "2024-25",
        createdAt: serverTimestamp(),
      });
    }

    setTtBulkUploading(false);
    setTtBulkDone(true);
    setTimeout(() => {
      setShowBulkTT(false);
      setTtBulkPreview([]);
      setTtBulkDone(false);
      load();
    }, 1500);
  };

  const addClass = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newClass.trim()) return;
    await timetableService.addClass(newClass.trim());
    setNewClass("");
    setShowAddClass(false);
    load();
  };

  const deleteClass = async (id: string) => {
    if (!confirm("Delete this timetable?")) return;
    await timetableService.delete(id);
    setSelected(null);
    load();
  };

  const saveSlot = async () => {
    if (!selected || !editingSlot || !slotForm.teacherId) return;
    const { day, period } = editingSlot;
    const schedule = { ...(selected.schedule || {}) };
    if (!schedule[day]) schedule[day] = {};
    schedule[day][period] = {
      teacherId: slotForm.teacherId,
      subjectId: slotForm.subjectId,
      class: selected.className,
    };
    await timetableService.updateSchedule(selected.id, schedule);
    setEditingSlot(null);
    setSlotForm({ teacherId: "", subjectId: "" });
    load();
  };

  const clearSlot = async (day: string, period: string) => {
    if (!selected) return;
    const schedule = { ...(selected.schedule || {}) };
    if (schedule[day]) {
      delete schedule[day][period];
    }
    await timetableService.updateSchedule(selected.id, schedule);
    setSelected({ ...selected, schedule });
  };

  const getTeacherName = (id: string) => teacherNames[id] || "";
  const getSubjectName = (id: string) => subjectNames[id] || "";

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 flex-wrap">
        {timetables.map((tt) => (
          <button
            key={tt.id}
            onClick={() => setSelected(tt)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              selected?.id === tt.id
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {tt.className}
          </button>
        ))}
        <button
          onClick={() => setShowAddClass(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Class
        </button>
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-all disabled:opacity-60"
        >
          {seeding ? (
            <>
              <div className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" /> Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" /> Auto-Generate Timetable
            </>
          )}
        </button>
        <button
          onClick={() => setShowBulkTT(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-all"
        >
          <FileSpreadsheet className="w-4 h-4" /> Import CSV
        </button>
      </div>

      {showAddClass && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="font-semibold text-gray-800 mb-4">Add Class Timetable</h2>
            <form onSubmit={addClass} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Class Name</label>
                <input
                  className="input"
                  placeholder="e.g. Grade 9-A"
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  required
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowAddClass(false)} className="btn-outline flex-1">
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1 justify-center">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBulkTT && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-semibold text-gray-800">Import Timetable from CSV</h2>
                <p className="text-xs text-gray-400 mt-0.5">Columns: className, day, period, teacherEmail, subject</p>
              </div>
              <button
                onClick={() => {
                  setShowBulkTT(false);
                  setTtBulkPreview([]);
                }}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              onClick={() => ttFileRef.current?.click()}
              className="border-2 border-dashed border-emerald-200 rounded-xl p-8 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 transition-all mb-4"
            >
              <Upload className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">Click to upload timetable CSV</p>
              <p className="text-xs text-gray-400 mt-1">Format: className, day, period, teacherEmail, subject</p>
              <input
                ref={ttFileRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleTTFileUpload}
                className="hidden"
              />
            </div>

            {ttBulkPreview.length > 0 && (
              <div className="mb-4 bg-gray-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-gray-500 mb-2">{ttBulkPreview.length} slots found</p>
                <p className="text-xs text-gray-400">
                  Classes: {[...new Set(ttBulkPreview.map((r) => r.className || r.class || r.Class))].join(", ")}
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowBulkTT(false);
                  setTtBulkPreview([]);
                }}
                className="btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleTTBulkUpload}
                disabled={!ttBulkPreview.length || ttBulkUploading || ttBulkDone}
                className="btn-primary flex-1 justify-center"
              >
                {ttBulkDone ? (
                  <>
                    <CheckCircle className="w-4 h-4" /> Imported!
                  </>
                ) : ttBulkUploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Importing...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" /> Import Timetable
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingSlot && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="font-semibold text-gray-800 mb-1">Assign Slot</h2>
            <p className="text-sm text-gray-400 mb-5">{editingSlot.day} — Period {editingSlot.period}</p>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Teacher</label>
                <select
                  className="input"
                  value={slotForm.teacherId}
                  onChange={(e) => setSlotForm({ ...slotForm, teacherId: e.target.value })}
                  required
                >
                  <option value="">Select teacher...</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.primarySubject})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Subject</label>
                <select
                  className="input"
                  value={slotForm.subjectId}
                  onChange={(e) => setSlotForm({ ...slotForm, subjectId: e.target.value })}
                >
                  <option value="">Select subject...</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setEditingSlot(null)} className="btn-outline flex-1">
                  Cancel
                </button>
                <button onClick={saveSlot} className="btn-primary flex-1 justify-center">
                  Save Slot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : selected ? (
        <div className="card overflow-x-auto p-0">
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">{selected.className} — Timetable</h2>
            <button
              onClick={() => deleteClass(selected.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" /> Delete Class
            </button>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide w-28">Period</th>
                {DAYS.map((d) => (
                  <th key={d} className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((period) => (
                <tr key={period} className="border-t border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <span className="w-7 h-7 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center text-xs font-bold">
                      {period}
                    </span>
                  </td>
                  {DAYS.map((day) => {
                    const slot = selected.schedule?.[day]?.[period];
                    const teacherName = slot ? getTeacherName(slot.teacherId) : "";
                    const subjectName = slot ? getSubjectName(slot.subjectId) : "";
                    return (
                      <td key={day} className="px-3 py-2">
                        {slot && teacherName ? (
                          <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-2 group relative">
                            <p className="text-xs font-semibold text-emerald-800 truncate">{teacherName}</p>
                            {subjectName && <p className="text-xs text-emerald-600 truncate">{subjectName}</p>}
                            <button
                              onClick={() => clearSlot(day, period)}
                              className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-all"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingSlot({ day, period });
                              setSlotForm({ teacherId: "", subjectId: "" });
                            }}
                            className="w-full h-12 border-2 border-dashed border-gray-200 rounded-lg text-gray-300 hover:border-emerald-300 hover:text-emerald-400 hover:bg-emerald-50 transition-all text-xs"
                          >
                            + Assign
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card text-center py-16">
          <p className="text-gray-400 font-medium">No class selected</p>
          <p className="text-gray-300 text-sm">Add a class to start building timetables</p>
        </div>
      )}
    </div>
  );
}
