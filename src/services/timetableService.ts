import { db } from "../config/firebase";
import { collection, addDoc, deleteDoc, doc, getDocs, query, orderBy, serverTimestamp, updateDoc } from "firebase/firestore";
import type { Timetable } from "../types";

export const timetableService = {
  getAll: async (): Promise<Timetable[]> => {
    const snap = await getDocs(query(collection(db, "timetable"), orderBy("createdAt", "desc")));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Timetable));
  },

  addClass: async (className: string) => {
    const ref = await addDoc(collection(db, "timetable"), {
      className,
      schedule: {},
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  updateSchedule: async (id: string, schedule: Record<string, Record<string, unknown>>) => {
    await updateDoc(doc(db, "timetable", id), { schedule });
  },

  delete: async (id: string) => {
    await deleteDoc(doc(db, "timetable", id));
  },
};
