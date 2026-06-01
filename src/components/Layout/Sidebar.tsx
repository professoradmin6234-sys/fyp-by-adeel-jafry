import { NavLink, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { authService } from "../../services/authService";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Calendar,
  FileText,
  Settings,
  LogOut,
  GraduationCap,
  ClipboardList,
  RefreshCw,
} from "lucide-react";

const adminNav = [
  { to: "/admin", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/teachers", icon: Users, label: "Teachers" },
  { to: "/admin/subjects", icon: BookOpen, label: "Subjects" },
  { to: "/admin/timetable", icon: Calendar, label: "Timetable" },
  { to: "/admin/leaves", icon: ClipboardList, label: "Leave Requests" },
  { to: "/admin/replacements", icon: RefreshCw, label: "Replacements" },
  { to: "/admin/reports", icon: FileText, label: "Reports" },
  { to: "/admin/settings", icon: Settings, label: "Settings" },
];

const teacherNav = [
  { to: "/teacher", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/teacher/leaves", icon: ClipboardList, label: "My Leaves" },
  { to: "/teacher/timetable", icon: Calendar, label: "My Timetable" },
];

export default function Sidebar({ role }: { role: "admin" | "teacher" }) {
  const { user, setUser } = useAuthStore();
  const navigate = useNavigate();
  const nav = role === "admin" ? adminNav : teacherNav;

  const handleLogout = async () => {
    await authService.logout();
    setUser(null);
    navigate("/login");
  };

  return (
    <aside className="sticky top-0 h-screen w-64 flex-shrink-0 bg-emerald-sidebar flex flex-col overflow-y-auto">
      <div className="px-6 py-5 border-b border-emerald-700/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-amber-400 rounded-xl flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-5 h-5 text-emerald-900" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">School of</p>
            <p className="text-amber-400 font-bold text-sm leading-tight">Excellence</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/admin" || to === "/teacher"}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-emerald-600/60 text-white"
                  : "text-emerald-200 hover:bg-emerald-700/40 hover:text-white"
              }`
            }
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-emerald-700/50">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 bg-emerald-600 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-bold">{user?.name?.[0]?.toUpperCase()}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium truncate">{user?.name}</p>
            <p className="text-emerald-300 text-xs truncate capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-emerald-200 hover:bg-red-500/20 hover:text-red-300 w-full transition-all"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
