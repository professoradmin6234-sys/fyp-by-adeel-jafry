import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

const pageTitles: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/teachers": "Teachers",
  "/admin/subjects": "Subjects",
  "/admin/timetable": "Timetable",
  "/admin/leaves": "Leave Requests",
  "/admin/replacements": "Replacements",
  "/admin/reports": "Reports",
  "/admin/settings": "Settings",
  "/admin/profile": "My Profile",
};

export default function AdminLayout() {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || "Dashboard";

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar role="admin" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
