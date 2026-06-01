import { useEffect, useState, useRef, type FormEvent } from "react";
import {
  Plus,
  Trash2,
  BookOpen,
  Search,
  Upload,
  Download,
  FileSpreadsheet,
  X,
  CheckCircle,
} from "lucide-react";
import { db } from "../../config/firebase";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  orderBy,
  query,
} from "firebase/firestore";
import * as XLSX from "xlsx";

interface Subject {
  id: string;
  name: string;
  code: string;
}

const COLORS = [
  "bg-emerald-100 text-emerald-700 border-emerald-200",
  "bg-amber-100 text-amber-700 border-amber-200",
  "bg-blue-100 text-blue-700 border-blue-200",
  "bg-purple-100 text-purple-700 border-purple-200",
  "bg-rose-100 text-rose-700 border-rose-200",
  "bg-cyan-100 text-cyan-700 border-cyan-200",
  "bg-orange-100 text-orange-700 border-orange-200",
  "bg-teal-100 text-teal-700 border-teal-200",
  "bg-indigo-100 text-indigo-700 border-indigo-200",
];

export default function Subjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", code: "" });
  const [bulkPreview, setBulkPreview] = useState<any[]>([]);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkDone, setBulkDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const snap = await getDocs(query(collection(db, "subjects"), orderBy("createdAt", "desc")));
    setSubjects(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Subject)));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = form.name.trim();
    const code = form.code.trim();
    if (!name || !code) return;
    if (subjects.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      alert("Subject already exists!");
      return;
    }
    await addDoc(collection(db, "subjects"), { name, code, createdAt: serverTimestamp() });
    setForm({ name: "", code: "" });
    setShowForm(false);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this subject?")) return;
    await deleteDoc(doc(db, "subjects", id));
    load();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target?.result, { type: "binary" });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]) as any[];
      setBulkPreview(rows);
    };
    reader.readAsBinaryString(file);
  };

  const handleBulkUpload = async () => {
    setBulkUploading(true);
    for (const row of bulkPreview) {
      const name = row.name || row.Name || row.subject || "";
      const code = row.code || row.Code || row.CODE || (name.substring(0, 4).toUpperCase() + "-101");
      if (!name) continue;
      const exists = subjects.some((s) => s.name.toLowerCase() === name.toLowerCase());
      if (!exists) {
        await addDoc(collection(db, "subjects"), { name, code, createdAt: serverTimestamp() });
      }
    }
    setBulkUploading(false);
    setBulkDone(true);
    setTimeout(() => {
      setShowBulk(false);
      setBulkPreview([]);
      setBulkDone(false);
      if (fileRef.current) fileRef.current.value = "";
      load();
    }, 1500);
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      { name: "Mathematics", code: "MATH-101" },
      { name: "Physics", code: "PHY-101" },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Subjects");
    XLSX.writeFile(wb, "subjects-template.xlsx");
  };

  const filtered = subjects.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input pl-9 w-64"
            placeholder="Search subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowBulk(true)}
            className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 rounded-lg text-sm font-medium transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" /> Bulk Upload
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Subject
          </button>
        </div>
      </div>

      {showBulk && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-semibold text-gray-800">Bulk Upload Subjects</h2>
                <p className="text-xs text-gray-400 mt-0.5">CSV or Excel with name, code columns</p>
              </div>
              <button
                onClick={() => {
                  setShowBulk(false);
                  setBulkPreview([]);
                }}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-emerald-200 rounded-xl p-8 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 transition-all mb-4"
            >
              <Upload className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">Click to upload CSV or Excel</p>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            <button
              onClick={downloadTemplate}
              className="flex items-center gap-2 text-xs text-emerald-600 hover:text-emerald-800 mb-4 font-medium"
            >
              <Download className="w-3.5 h-3.5" /> Download template
            </button>

            {bulkPreview.length > 0 && (
              <div className="mb-4 bg-gray-50 rounded-xl p-3 max-h-40 overflow-y-auto">
                <p className="text-xs font-semibold text-gray-500 mb-2">{bulkPreview.length} subjects found:</p>
                <div className="flex flex-wrap gap-2">
                  {bulkPreview.map((row, i) => (
                    <span
                      key={i}
                      className="text-xs bg-white border border-gray-200 px-2 py-1 rounded-lg text-gray-700"
                    >
                      {row.name || row.Name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => { setShowBulk(false); setBulkPreview([]); }} className="btn-outline flex-1">
                Cancel
              </button>
              <button
                onClick={handleBulkUpload}
                disabled={!bulkPreview.length || bulkUploading || bulkDone}
                className="btn-primary flex-1 justify-center"
              >
                {bulkDone ? (
                  <>
                    <CheckCircle className="w-4 h-4" /> Done!
                  </>
                ) : bulkUploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" /> Upload {bulkPreview.length} Subjects
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="font-semibold text-gray-800 mb-5">Add New Subject</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Subject Name</label>
                <input
                  className="input"
                  placeholder="e.g. Mathematics"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Subject Code</label>
                <input
                  className="input"
                  placeholder="e.g. MATH-101"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  required
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowForm(false)} className="btn-outline flex-1">
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1 justify-center">
                  Add Subject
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((s, i) => (
            <div key={s.id} className={`card border ${COLORS[i % COLORS.length].split(" ")[2]} hover:shadow-elevated transition-shadow`}>
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${COLORS[i % COLORS.length]}`}>
                  <BookOpen className="w-5 h-5" />
                </div>
                <button
                  onClick={() => handleDelete(s.id)}
                  className="p-1.5 hover:bg-red-50 rounded-lg text-gray-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="font-semibold text-gray-800">{s.name}</p>
              <p className={`text-xs font-mono font-medium mt-1 ${COLORS[i % COLORS.length].split(" ")[1]}`}>{s.code}</p>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-4 card text-center py-16">
              <BookOpen className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-medium">No subjects yet</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
