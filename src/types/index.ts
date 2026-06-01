export type UserRole = "admin" | "teacher";

export interface User {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  teacherId?: string;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  phone?: string;
  gender?: string;
  qualification?: string;
  primarySubject: string;
  secondarySubject?: string;
  joiningDate?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
}

export interface TimetableSlot {
  teacherId: string;
  subjectId: string;
  class: string;
}

export interface Timetable {
  id: string;
  className: string;
  schedule: {
    [day: string]: {
      [period: string]: TimetableSlot;
    };
  };
  academicYear: string;
}

export interface Leave {
  id: string;
  teacherId: string;
  teacherName: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  appliedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface ReplacementSuggestion {
  teacher: Teacher;
  score: number;
  matchType: "primary" | "secondary";
  weeklyLoad: number;
}

export interface Replacement {
  id: string;
  leaveId: string;
  absentTeacherId: string;
  replacementTeacherId: string;
  date: string;
  period: string;
  subject: string;
  class: string;
  status: "assigned" | "pending";
  aiSuggested: boolean;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  type: "leave_applied" | "leave_approved" | "leave_rejected" | "replacement_assigned";
  createdAt: string;
}
