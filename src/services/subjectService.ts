import { db } from "../config/firebase";
import { collection, addDoc, deleteDoc, doc, getDocs, query, orderBy, serverTimestamp } from "firebase/firestore";
import type { Subject } from "../types";

export const subjectService = {
  getAll: async (): Promise<Subject[]> => {
    const snap = await getDocs(query(collection(db, "subjects"), orderBy("createdAt", "desc")));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Subject));
  },

  buildNameMap: (subjects: Subject[]) =>
    Object.fromEntries(subjects.map((subject) => [subject.id, subject.name])) as Record<string, string>,

  add: async (subject: Omit<Subject, "id" | "createdAt">) => {
    const ref = await addDoc(collection(db, "subjects"), {
      ...subject,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  delete: async (id: string) => {
    await deleteDoc(doc(db, "subjects", id));
  },
};
