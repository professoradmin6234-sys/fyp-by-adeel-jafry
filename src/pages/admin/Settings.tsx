import { useState } from "react";
import { Save, School, Lock, Bell } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { auth } from "../../config/firebase";
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";

export default function Settings() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<"school" | "security" | "notifications">("school");
  const [schoolForm, setSchoolForm] = useState({
    name: "School of Excellence",
    address: "",
    phone: "",
    email: user?.email || "",
  });
  const [passForm, setPassForm] = useState({ current: "", newPass: "", confirm: "" });
  const [passMsg, setPassMsg] = useState({ text: "", type: "" });
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState({
    leaveApplied: true,
    leaveApproved: true,
    replacement: true,
  });

  const handleSchoolSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setSaving(false);
    alert("School settings saved!");
  };

  const handlePassChange = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPassMsg({ text: "", type: "" });

    if (passForm.newPass !== passForm.confirm) {
      setPassMsg({ text: "Passwords do not match", type: "error" });
      return;
    }
    if (passForm.newPass.length < 6) {
      setPassMsg({ text: "Password must be at least 6 characters", type: "error" });
      return;
    }

    setSaving(true);
    try {
      const firebaseUser = auth.currentUser!;
      const credential = EmailAuthProvider.credential(firebaseUser.email!, passForm.current);
      await reauthenticateWithCredential(firebaseUser, credential);
      await updatePassword(firebaseUser, passForm.newPass);
      setPassMsg({ text: "Password updated successfully!", type: "success" });
      setPassForm({ current: "", newPass: "", confirm: "" });
    } catch {
      setPassMsg({ text: "Current password is incorrect", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "school", label: "School Info", icon: School },
    { id: "security", label: "Security", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
  ] as const;

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === id ? "bg-white shadow-sm text-emerald-700" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {activeTab === "school" && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-5">School Information</h2>
          <form onSubmit={handleSchoolSave} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">School Name</label>
              <input
                className="input"
                value={schoolForm.name}
                onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Address</label>
              <input
                className="input"
                placeholder="School address"
                value={schoolForm.address}
                onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Phone</label>
                <input
                  className="input"
                  placeholder="+92 300 0000000"
                  value={schoolForm.phone}
                  onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Email</label>
                <input
                  className="input"
                  type="email"
                  value={schoolForm.email}
                  onChange={(e) => setSchoolForm({ ...schoolForm, email: e.target.value })}
                />
              </div>
            </div>
            <div className="pt-2">
              <button type="submit" disabled={saving} className="btn-primary">
                <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === "security" && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-1">Change Password</h2>
          <p className="text-sm text-gray-400 mb-5">Logged in as: {user?.email}</p>
          {passMsg.text && (
            <div
              className={`p-3 rounded-lg text-sm mb-4 ${
                passMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                  : "bg-red-50 text-red-600 border border-red-100"
              }`}
            >
              {passMsg.text}
            </div>
          )}
          <form onSubmit={handlePassChange} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Current Password</label>
              <input
                className="input"
                type="password"
                value={passForm.current}
                onChange={(e) => setPassForm({ ...passForm, current: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">New Password</label>
              <input
                className="input"
                type="password"
                placeholder="Min 6 characters"
                value={passForm.newPass}
                onChange={(e) => setPassForm({ ...passForm, newPass: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Confirm New Password</label>
              <input
                className="input"
                type="password"
                value={passForm.confirm}
                onChange={(e) => setPassForm({ ...passForm, confirm: e.target.value })}
                required
              />
            </div>
            <button type="submit" disabled={saving} className="btn-primary">
              <Lock className="w-4 h-4" /> {saving ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-5">Notification Preferences</h2>
          <div className="space-y-4">
            {[
              {
                key: "leaveApplied",
                label: "New Leave Request",
                desc: "When a teacher applies for leave",
              },
              {
                key: "leaveApproved",
                label: "Leave Status Update",
                desc: "When leave is approved or rejected",
              },
              {
                key: "replacement",
                label: "Replacement Assigned",
                desc: "When a replacement teacher is assigned",
              },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-gray-800">{label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
                </div>
                <button
                  onClick={() =>
                    setNotifications((current) => ({
                      ...current,
                      [key]: !current[key as keyof typeof current],
                    }))
                  }
                  className={`w-11 h-6 rounded-full transition-all relative ${
                    notifications[key as keyof typeof notifications] ? "bg-emerald-500" : "bg-gray-200"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                      notifications[key as keyof typeof notifications] ? "left-5" : "left-0.5"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
          <button className="btn-primary mt-5">
            <Save className="w-4 h-4" /> Save Preferences
          </button>
        </div>
      )}
    </div>
  );
}
