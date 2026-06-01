import { db } from "../config/firebase";
import { collection, addDoc, getDocs, serverTimestamp, deleteDoc, doc } from "firebase/firestore";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const PERIODS = ["1", "2", "3", "4", "5", "6", "7", "8"];

const CLASSES = [
  "Grade 9-A",
  "Grade 9-B",
  "Grade 10-A",
  "Grade 10-B",
  "Grade 11-Science",
  "Grade 11-Arts",
  "Grade 12-Science",
  "Grade 12-Arts",
];

export async function seedTimetable() {
  const teacherSnap = await getDocs(collection(db, "teachers"));
  const teachers = teacherSnap.docs.map((d) => ({ id: d.id, ...d.data() } as any));

  if (teachers.length < 5) {
    alert("Upload teachers first via CSV before seeding timetable!");
    return;
  }

  const existing = await getDocs(collection(db, "timetable"));
  for (const d of existing.docs) {
    await deleteDoc(doc(db, "timetable", d.id));
  }

  const subjectTeacherMap: Record<string, string[]> = {};
  teachers.forEach((t: any) => {
    if (t.primarySubject) {
      if (!subjectTeacherMap[t.primarySubject]) subjectTeacherMap[t.primarySubject] = [];
      subjectTeacherMap[t.primarySubject].push(t.id);
    }
    if (t.secondarySubject) {
      if (!subjectTeacherMap[t.secondarySubject]) subjectTeacherMap[t.secondarySubject] = [];
      subjectTeacherMap[t.secondarySubject].push(t.id);
    }
  });

  const subjects = Object.keys(subjectTeacherMap);
  const teacherSlotMap: Record<string, Set<string>> = {};

  const isTeacherFree = (teacherId: string, day: string, period: string) => {
    const key = `${teacherId}-${day}-${period}`;
    return !teacherSlotMap[key];
  };

  const bookTeacher = (teacherId: string, day: string, period: string) => {
    teacherSlotMap[`${teacherId}-${day}-${period}`] = new Set();
  };

  for (const className of CLASSES) {
    const schedule: Record<string, Record<string, any>> = {};

    for (const day of DAYS) {
      schedule[day] = {};
      const periodsToFill = PERIODS.slice(0, 6);
      let subjectIndex = 0;

      for (const period of periodsToFill) {
        let assigned = false;
        for (let attempt = 0; attempt < subjects.length; attempt++) {
          const subject = subjects[(subjectIndex + attempt) % subjects.length];
          const candidates = subjectTeacherMap[subject] || [];
          const teacherId = candidates.find((tid) => isTeacherFree(tid, day, period));
          if (teacherId) {
            schedule[day][period] = {
              teacherId,
              subjectId: subject,
              class: className,
            };
            bookTeacher(teacherId, day, period);
            subjectIndex = (subjectIndex + attempt + 1) % subjects.length;
            assigned = true;
            break;
          }
        }
        if (!assigned) {
          schedule[day][period] = null;
        }
      }
    }

    for (const day of DAYS) {
      for (const period of PERIODS) {
        if (!schedule[day][period]) {
          delete schedule[day][period];
        }
      }
    }

    await addDoc(collection(db, "timetable"), {
      className,
      schedule,
      academicYear: "2024-25",
      createdAt: serverTimestamp(),
    });
  }

  return true;
}
