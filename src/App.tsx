import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { authService } from "./services/authService";
import { useAuthStore } from "./store/authStore";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/Layout/AdminLayout";
import TeacherLayout from "./components/Layout/TeacherLayout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AdminDashboard from "./pages/admin/Dashboard";
import Teachers from "./pages/admin/Teachers";
import LeaveRequests from "./pages/admin/LeaveRequests";
import Replacements from "./pages/admin/Replacements";
import Subjects from "./pages/admin/Subjects";
import Timetable from "./pages/admin/Timetable";
import Reports from "./pages/admin/Reports";
import Settings from "./pages/admin/Settings";
import Profile from "./pages/admin/Profile";
import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import TeacherLeaves from "./pages/teacher/TeacherLeaves";
import TeacherTimetable from "./pages/teacher/TeacherTimetable";
import NotFound from "./pages/NotFound";

function RootRedirect() {
  const { user, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin" : "/teacher"} replace />;
}

export default function App() {
  const { setUser, setLoading } = useAuthStore();

  useEffect(() => {
    const unsub = authService.onAuthChange((user) => {
      setUser(user);
      setLoading(false);
    });

    return unsub;
  }, [setLoading, setUser]);

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="teachers" element={<Teachers />} />
        <Route path="subjects" element={<Subjects />} />
        <Route path="timetable" element={<Timetable />} />
        <Route path="leaves" element={<LeaveRequests />} />
        <Route path="replacements" element={<Replacements />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route
        path="/teacher"
        element={
          <ProtectedRoute role="teacher">
            <TeacherLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TeacherDashboard />} />
        <Route path="leaves" element={<TeacherLeaves />} />
        <Route path="timetable" element={<TeacherTimetable />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
