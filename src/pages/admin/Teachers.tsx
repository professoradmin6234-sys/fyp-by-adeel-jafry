import { useEffect, useState, useRef, type FormEvent } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Upload,
  Download,
  FileSpreadsheet,
  X,
  CheckCircle,
} from "lucide-react";
import { teacherService } from "../../services/teacherService";
import type { Teacher } from "../../types";
import * as XLSX from "xlsx";

export default function Teachers() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [bulkPreview, setBulkPreview] = useState<any[]>([]);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkDone, setBulkDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    primarySubject: "",
    secondarySubject: "",
    qualification: "",
    gender: "Male",
    joiningDate: "",
  });

  const load = () => teacherService.getAll().then(setTeachers).finally(() => setLoading(false));
  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editing) {
      await teacherService.update(editing.id, form);
    } else {
      await teacherService.add({ ...form, isActive: true });
    }
    setShowForm(false);
    setEditing(null);
    setForm({
      name: "",
      email: "",
      phone: "",
      primarySubject: "",
      secondarySubject: "",
      qualification: "",
      gender: "Male",
      joiningDate: "",
    });
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this teacher?")) return;
    await teacherService.delete(id);
    load();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = evt.target?.result;
      if (!data) return;
      const workbook = XLSX.read(data, { type: "binary" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet) as any[];
      setBulkPreview(rows);
    };
    reader.readAsBinaryString(file);
  };

  const handleBulkUpload = async () => {
    if (!bulkPreview.length) return;
    setBulkUploading(true);
    for (const row of bulkPreview) {
      const teacher = {
        name: row.name || row.Name || "",
        email: row.email || row.Email || "",
        phone: row.phone || row.Phone || "",
        primarySubject:
          row.primarySubject || row["Primary Subject"] || row.primary_subject || "",
        secondarySubject:
          row.secondarySubject || row["Secondary Subject"] || row.secondary_subject || "",
        qualification: row.qualification || row.Qualification || "",
        gender: row.gender || row.Gender || "Male",
        joiningDate: row.joiningDate || row["Joining Date"] || row.joining_date || "",
        isActive: true,
        createdAt: new Date().toISOString(),
      } as Teacher;
      if (teacher.name && teacher.email) {
        await teacherService.add(teacher);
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
      {
        name: "Ahmed Raza",
        email: "ahmed@school.com",
        phone: "03001234561",
        primarySubject: "Mathematics",
        secondarySubject: "Physics",
        qualification: "M.Sc Mathematics",
        gender: "Male",
        joiningDate: "2024-01-15",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Teachers");
    XLSX.writeFile(wb, "teachers-template.xlsx");
  };

  const filtered = teachers.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.primarySubject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input pl-9 w-64"
            placeholder="Search teachers..."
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
            <Plus className="w-4 h-4" /> Add Teacher
          </button>
        </div>
      </div>

      {showBulk && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-semibold text-gray-800">Bulk Upload Teachers</h2>
                <p className="text-xs text-gray-400 mt-0.5">Upload CSV or Excel file with teacher data</p>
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
              <p className="text-sm font-medium text-gray-700">Click to upload CSV or Excel file</p>
              <p className="text-xs text-gray-400 mt-1">Supports .csv, .xlsx, .xls formats</p>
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
              <Download className="w-3.5 h-3.5" /> Download template file
            </button>

            {bulkPreview.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Preview — {bulkPreview.length} teachers found
                </p>
                <div className="overflow-x-auto max-h-48 rounded-lg border border-gray-100">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        {[
                          "Name",
                          "Email",
                          "Primary Subject",
                          "Secondary Subject",
                          "Gender",
                        ].map((h) => (
                          <th key={h} className="text-left px-3 py-2 text-gray-500 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {bulkPreview.map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-3 py-2 font-medium text-gray-800">{row.name || row.Name}</td>
                          <td className="px-3 py-2 text-gray-500">{row.email || row.Email}</td>
                          <td className="px-3 py-2">
                            <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded text-xs">
                              {row.primarySubject || row["Primary Subject"]}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-gray-400">{row.secondarySubject || row["Secondary Subject"]}</td>
                          <td className="px-3 py-2 text-gray-500">{row.gender || row.Gender}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowBulk(false);
                  setBulkPreview([]);
                }}
                className="btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkUpload}
                disabled={!bulkPreview.length || bulkUploading || bulkDone}
                className="btn-primary flex-1 justify-center"
              >
                {bulkDone ? (
                  <>
                    <CheckCircle className="w-4 h-4" /> Uploaded!
                  </>
                ) : bulkUploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Uploading {bulkPreview.length} teachers...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" /> Upload {bulkPreview.length} Teachers
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="font-semibold text-gray-800 mb-5">{editing ? "Edit Teacher" : "Add New Teacher"}</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs font-medium text-gray-600 mb-1 block">Full Name</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Email</label>
                <input
                  className="input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Phone</label>
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Primary Subject</label>
                <input
                  className="input"
                  value={form.primarySubject}
                  onChange={(e) => setForm({ ...form, primarySubject: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Secondary Subject</label>
                <input
                  className="input"
                  value={form.secondarySubject}
                  onChange={(e) => setForm({ ...form, secondarySubject: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Qualification</label>
                <input
                  className="input"
                  value={form.qualification}
                  onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Gender</label>
                <select
                  className="input"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option>Male</option>
                  <option>Female</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium text-gray-600 mb-1 block">Joining Date</label>
                <input
                  className="input"
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                />
              </div>
              <div className="col-span-2 flex gap-3 mt-2">
                <button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="btn-outline flex-1">
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1 justify-center">
                  {editing ? "Update" : "Add Teacher"}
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((t) => (
            <div key={t.id} className="card hover:shadow-elevated transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center">
                    <span className="text-white font-bold text-sm">{t.name[0]}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.email}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setEditing(t);
                      setForm({
                        name: t.name,
                        email: t.email,
                        phone: t.phone || "",
                        primarySubject: t.primarySubject,
                        secondarySubject: t.secondarySubject || "",
                        qualification: t.qualification || "",
                        gender: t.gender || "Male",
                        joiningDate: t.joiningDate || "",
                      });
                      setShowForm(true);
                    }}
                    className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-emerald-600 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                    {t.primarySubject}
                  </span>
                  {t.secondarySubject && (
                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                      {t.secondarySubject}
                    </span>
                  )}
                </div>
                {t.qualification && (
                  <p className="text-xs text-gray-400">{t.qualification} · {t.gender}</p>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-3 card text-center py-16">
              <Upload className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-medium">No teachers found</p>
              <p className="text-gray-300 text-sm">Add teachers manually or use bulk upload</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
