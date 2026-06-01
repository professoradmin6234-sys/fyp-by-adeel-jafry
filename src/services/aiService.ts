import type {
  Teacher,
  Timetable,
  Leave,
  ReplacementSuggestion,
  TimetableSlot,
} from "../types";

export const aiService = {
  getSuggestions: (
    absentTeacherId: string,
    subjectId: string,
    day: string,
    period: string,
    allTeachers: Teacher[],
    allLeaves: Leave[],
    allTimetables: Timetable[]
  ): ReplacementSuggestion[] => {
    const today = new Date().toISOString().split("T")[0];

    const onLeaveIds = new Set(
      allLeaves
        .filter((l) => l.status === "approved" && l.startDate <= today && l.endDate >= today)
        .map((l) => l.teacherId)
    );

    const busyIds = new Set<string>();
    allTimetables.forEach((tt) => {
      const slot = tt.schedule?.[day]?.[period];
      if (slot?.teacherId) busyIds.add(slot.teacherId);
    });

    const candidates = allTeachers.filter(
      (t) => t.id !== absentTeacherId && t.isActive && !onLeaveIds.has(t.id) && !busyIds.has(t.id)
    );

    return candidates
      .map((t) => {
        let score = 0;
        let matchType: "primary" | "secondary" = "secondary";
        let weeklyLoad = 0;

        if (t.primarySubject === subjectId) {
          score += 50;
          matchType = "primary";
        } else if (t.secondarySubject === subjectId) {
          score += 30;
          matchType = "secondary";
        } else {
          score += 10;
        }

        allTimetables.forEach((tt) => {
          Object.values(tt.schedule || {}).forEach((daySchedule) => {
            Object.values(daySchedule || {}).forEach((slot) => {
              const typedSlot = slot as TimetableSlot | undefined;
              if (typedSlot?.teacherId === t.id) weeklyLoad++;
            });
          });
        });

        score += Math.max(0, 30 - weeklyLoad);
        return { teacher: t, score, matchType, weeklyLoad };
      })
      .filter((s) => s.score > 10)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  },
};
