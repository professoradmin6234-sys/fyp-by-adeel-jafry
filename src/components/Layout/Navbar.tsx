import { useState, useRef, useEffect } from "react";
import { Bell, Settings, Search, User, LogOut, ChevronDown } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { authService } from "../../services/authService";
import { db } from "../../config/firebase";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import type { Notification } from "../../types";

export default function Navbar({ title }: { title: string }) {
  const { user, setUser } = useAuthStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const clickedInsideProfile = dropdownRef.current?.contains(e.target as Node);
      const clickedInsideNotif = notifRef.current?.contains(e.target as Node);
      if (!clickedInsideProfile && !clickedInsideNotif) {
        setShowDropdown(false);
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    const loadNotifications = async () => {
      if (!user?.uid) return;
      const snap = await getDocs(
        query(
          collection(db, "notifications"),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc")
        )
      );
      setNotifications(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Notification)));
    };
    loadNotifications();
  }, [user]);

  const handleLogout = async () => {
    await authService.logout();
    setUser(null);
    navigate("/login");
  };

  const avatarLetter = (user?.name || "A")[0].toUpperCase();
  const profilePath = user?.role === "admin" ? "/admin/profile" : "/teacher/profile";
  const settingsPath = user?.role === "admin" ? "/admin/settings" : "/teacher/settings";

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-100 px-6 py-3 flex items-center justify-between shadow-sm">
      <div>
        <h1 className="text-lg font-semibold text-gray-800">{title}</h1>
        <p className="text-xs text-gray-400">
          {new Date().toLocaleDateString("en-PK", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="pl-9 pr-4 py-1.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 w-48"
            placeholder="Search..."
          />
        </div>

        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setShowNotifications((state) => !state);
              setShowDropdown(false);
            }}
            className="relative p-2 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Bell className="w-5 h-5 text-gray-500" />
            {notifications.filter((n) => !n.read).length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-800">Notifications</p>
                <p className="text-xs text-gray-500">Latest activity and alerts</p>
              </div>
              {notifications.length === 0 ? (
                <div className="p-4 text-sm text-gray-500">No notifications yet.</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {notifications.map((notification) => (
                    <div key={notification.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-gray-800">{notification.title}</p>
                        <span className="text-[11px] uppercase tracking-[0.15em] text-gray-400">
                          {new Date(notification.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{notification.message}</p>
                      {!notification.read && <span className="inline-flex px-2 py-0.5 mt-2 text-[11px] font-medium text-white bg-emerald-500 rounded-full">New</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <Link to={settingsPath} className="p-2 rounded-lg hover:bg-gray-50 transition-colors" title="Settings">
          <Settings className="w-5 h-5 text-gray-500" />
        </Link>

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown((state) => !state)}
            className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-gray-50 transition-colors group"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">{avatarLetter}</span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-gray-700 leading-tight">{user?.name}</p>
              <p className="text-xs text-gray-400 capitalize leading-tight">{user?.role}</p>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-gray-400 transition-transform hidden md:block ${
                showDropdown ? "rotate-180" : ""
              }`}
            />
          </button>

          {showDropdown && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
              <div className="px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-500">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <span className="text-white font-bold">{avatarLetter}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm truncate">{user?.name}</p>
                    <p className="text-emerald-100 text-xs truncate">{user?.email}</p>
                  </div>
                </div>
              </div>

              <div className="p-2">
                <Link
                  to={profilePath}
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors group"
                >
                  <div className="w-7 h-7 bg-emerald-100 rounded-lg flex items-center justify-center group-hover:bg-emerald-200 transition-colors">
                    <User className="w-3.5 h-3.5 text-emerald-700" />
                  </div>
                  <div>
                    <p className="font-medium">My Profile</p>
                    <p className="text-xs text-gray-400">View & edit profile</p>
                  </div>
                </Link>

                <Link
                  to={settingsPath}
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-700 hover:bg-gray-50 transition-colors group"
                >
                  <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center group-hover:bg-gray-200 transition-colors">
                    <Settings className="w-3.5 h-3.5 text-gray-600" />
                  </div>
                  <div>
                    <p className="font-medium">Settings</p>
                    <p className="text-xs text-gray-400">Preferences & security</p>
                  </div>
                </Link>

                <div className="border-t border-gray-100 my-1.5" />

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-500 hover:bg-red-50 w-full transition-colors group"
                >
                  <div className="w-7 h-7 bg-red-50 rounded-lg flex items-center justify-center group-hover:bg-red-100 transition-colors">
                    <LogOut className="w-3.5 h-3.5 text-red-500" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium">Logout</p>
                    <p className="text-xs text-red-300">Sign out of account</p>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
