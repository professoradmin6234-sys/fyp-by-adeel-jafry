import { useState, useEffect } from "react";
import { User, Mail, Lock, Camera, Save, Eye, EyeOff, CheckCircle } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { auth, db } from "../../config/firebase";
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { doc, updateDoc, getDoc } from "firebase/firestore";

export default function Profile() {
  const { user, setUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<"info" | "password">("info");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    school: "",
    designation: "",
  });

  const [passForm, setPassForm] = useState({
    current: "",
    newPass: "",
    confirm: "",
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.uid) return;
      const snap = await getDoc(doc(db, "users", user.uid));
      if (!snap.exists()) return;
      const data = snap.data();
      setProfileForm({
        name: data.name || user.name || "",
        email: data.email || user.email || "",
        phone: data.phone || "",
        school: data.school || "School of Excellence",
        designation: data.designation || "Administrator",
      });
    };
    loadProfile();
  }, [user]);

  const showMessage = (msg: string, isError = false) => {
    if (isError) setError(msg);
    else setSuccess(msg);
    setTimeout(() => {
      setSuccess("");
      setError("");
    }, 3000);
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    setError("");
    try {
      await updateDoc(doc(db, "users", user.uid), {
        name: profileForm.name,
        phone: profileForm.phone,
        school: profileForm.school,
        designation: profileForm.designation,
      });
      setUser({ ...user, name: profileForm.name });
      showMessage("Profile updated successfully!");
    } catch (err: any) {
      showMessage(err.message || "Failed to update profile", true);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (passForm.newPass !== passForm.confirm) {
      showMessage("New passwords do not match", true);
      return;
    }
    if (passForm.newPass.length < 6) {
      showMessage("Password must be at least 6 characters", true);
      return;
    }
    setSaving(true);
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser || !firebaseUser.email) throw new Error("Unable to authenticate user");
      const cred = EmailAuthProvider.credential(firebaseUser.email, passForm.current);
      await reauthenticateWithCredential(firebaseUser, cred);
      await updatePassword(firebaseUser, passForm.newPass);
      setPassForm({ current: "", newPass: "", confirm: "" });
      showMessage("Password updated successfully!");
    } catch (err: any) {
      if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        showMessage("Current password is incorrect", true);
      } else {
        showMessage(err.message || "Failed to update password", true);
      }
    } finally {
      setSaving(false);
    }
  };

  const avatarLetter = (user?.name || "A")[0].toUpperCase();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="card bg-gradient-to-r from-emerald-700 to-emerald-500 border-0">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-20 h-20 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
              <span className="text-white font-bold text-3xl">{avatarLetter}</span>
            </div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-amber-400 rounded-lg flex items-center justify-center cursor-pointer hover:bg-amber-500 transition-colors">
              <Camera className="w-3.5 h-3.5 text-emerald-900" />
            </div>
          </div>
          <div>
            <h2 className="text-white font-bold text-xl">{user?.name}</h2>
            <p className="text-emerald-100 text-sm">{user?.email}</p>
            <span className="inline-block mt-1.5 px-2.5 py-0.5 bg-white/20 text-white text-xs rounded-full font-medium capitalize">
              {user?.role}
            </span>
          </div>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3 rounded-xl">
          <CheckCircle className="w-4 h-4 flex-shrink-0" /> {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-xl">
          {error}
        </div>
      )}

      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
        {[
          { id: "info", label: "Personal Info", icon: User },
          { id: "password", label: "Change Password", icon: Lock },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id as "info" | "password")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === id
                ? "bg-white shadow-sm text-emerald-700"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {activeTab === "info" && (
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-5">Personal Information</h3>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs font-medium text-gray-600 mb-1 block">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    className="input pl-10"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="col-span-2">
                <label className="text-xs font-medium text-gray-600 mb-1 block">
                  Email Address <span className="text-gray-300">(read only)</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    className="input pl-10 bg-gray-50 text-gray-400 cursor-not-allowed"
                    value={profileForm.email}
                    readOnly
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Phone Number</label>
                <input
                  className="input"
                  placeholder="+92 300 0000000"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">Designation</label>
                <input
                  className="input"
                  placeholder="e.g. Principal"
                  value={profileForm.designation}
                  onChange={(e) => setProfileForm({ ...profileForm, designation: e.target.value })}
                />
              </div>

              <div className="col-span-2">
                <label className="text-xs font-medium text-gray-600 mb-1 block">School Name</label>
                <input
                  className="input"
                  placeholder="School of Excellence"
                  value={profileForm.school}
                  onChange={(e) => setProfileForm({ ...profileForm, school: e.target.value })}
                />
              </div>
            </div>

            <div className="pt-2">
              <button type="submit" disabled={saving} className="btn-primary">
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === "password" && (
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-1">Change Password</h3>
          <p className="text-sm text-gray-400 mb-5">
            Logged in as <span className="text-gray-600 font-medium">{user?.email}</span>
          </p>
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Current Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  className="input pl-10 pr-10"
                  type={showCurrent ? "text" : "password"}
                  placeholder="Enter current password"
                  value={passForm.current}
                  onChange={(e) => setPassForm({ ...passForm, current: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  className="input pl-10 pr-10"
                  type={showNew ? "text" : "password"}
                  placeholder="Min 6 characters"
                  value={passForm.newPass}
                  onChange={(e) => setPassForm({ ...passForm, newPass: e.target.value })}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passForm.newPass && (
                <div className="mt-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1 flex-1 rounded-full transition-all ${
                          passForm.newPass.length >= level * 2
                            ? level <= 1
                              ? "bg-red-400"
                              : level <= 2
                              ? "bg-amber-400"
                              : level <= 3
                              ? "bg-blue-400"
                              : "bg-emerald-500"
                            : "bg-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {passForm.newPass.length < 4
                      ? "Too short"
                      : passForm.newPass.length < 6
                      ? "Weak"
                      : passForm.newPass.length < 8
                      ? "Fair"
                      : "Strong"}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  className="input pl-10"
                  type="password"
                  placeholder="Repeat new password"
                  value={passForm.confirm}
                  onChange={(e) => setPassForm({ ...passForm, confirm: e.target.value })}
                  required
                />
              </div>
              {passForm.confirm && passForm.newPass !== passForm.confirm && (
                <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
              )}
              {passForm.confirm && passForm.newPass === passForm.confirm && passForm.confirm.length > 0 && (
                <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Passwords match
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving || passForm.newPass !== passForm.confirm}
                className="btn-primary disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                {saving ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
