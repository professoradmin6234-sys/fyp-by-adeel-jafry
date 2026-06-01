import type { Teacher, Leave } from "../types";

export interface TeacherLeaveSummary {
  name: string;
  email: string;
  primarySubject: string;
  totalLeaves: number;
  approvedLeaves: number;
  pendingLeaves: number;
}

export interface MonthlyLeaveTrend {
  month: string;
  count: number;
}

export const reportService = {
  downloadCSV: (data: any[], filename: string) => {
    if (!data.length) return;
    const keys = Object.keys(data[0]);
    const csv = [
      keys.join(","),
      ...data.map((row) => keys.map((k) => `"${row[k] ?? ""}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  buildLeaveSummaryByTeacher: (teachers: Teacher[], leaves: Leave[]): TeacherLeaveSummary[] =>
    teachers
      .map((t) => ({
        name: t.name,
        email: t.email,
        primarySubject: t.primarySubject,
        totalLeaves: leaves.filter((l) => l.teacherId === t.id).length,
        approvedLeaves: leaves.filter((l) => l.teacherId === t.id && l.status === "approved").length,
        pendingLeaves: leaves.filter((l) => l.teacherId === t.id && l.status === "pending").length,
      }))
      .sort((a, b) => b.totalLeaves - a.totalLeaves),

  buildMonthlyLeaveTrend: (leaves: Leave[], year = new Date().getFullYear()): MonthlyLeaveTrend[] => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: new Date(year, i).toLocaleString("default", { month: "long" }),
      count: leaves.filter((l) => new Date(l.appliedAt).getFullYear() === year && new Date(l.appliedAt).getMonth() === i).length,
    }));
    return months.filter((m) => m.count > 0);
  },
};
