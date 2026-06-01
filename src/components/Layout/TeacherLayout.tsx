import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

const pageTitles: Record<string, string> = {
  "/teacher": "My Dashboard",
  "/teacher/leaves": "My Leaves",
  "/teacher/timetable": "My Timetable",
};

export default function TeacherLayout() {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || "Dashboard";

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar role="teacher" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
