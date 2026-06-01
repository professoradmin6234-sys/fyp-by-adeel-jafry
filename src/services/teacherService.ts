import { db } from "../config/firebase";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import type { Teacher } from "../types";

export const teacherService = {
  getAll: async (): Promise<Teacher[]> => {
    const snap = await getDocs(query(collection(db, "teachers"), orderBy("createdAt", "desc")));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Teacher);
  },
  buildNameMap: (teachers: Teacher[]) =>
    Object.fromEntries(teachers.map((teacher) => [teacher.id, teacher.name])) as Record<string, string>,
  add: async (
    data: Omit<Teacher, "id" | "createdAt"> & Partial<Pick<Teacher, "createdAt">>
  ) => {
    const ref = await addDoc(collection(db, "teachers"), {
      ...data,
      createdAt: data.createdAt || serverTimestamp(),
    });
    return ref.id;
  },
  update: async (id: string, data: Partial<Teacher>) => {
    await updateDoc(doc(db, "teachers", id), data);
  },
  delete: async (id: string) => {
    await deleteDoc(doc(db, "teachers", id));
  },
};
