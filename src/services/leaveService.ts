import { db } from "../config/firebase";
import {
  collection,
  addDoc,
  updateDoc,
  getDocs,
  doc,
  query,
  where,
} from "firebase/firestore";
import type { Leave } from "../types";

export const leaveService = {
  getAll: async (): Promise<Leave[]> => {
    const snap = await getDocs(query(collection(db, "leaves")));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Leave))
      .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
  },
  getByTeacher: async (teacherId: string): Promise<Leave[]> => {
    const snap = await getDocs(query(collection(db, "leaves"), where("teacherId", "==", teacherId)));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Leave))
      .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
  },
  apply: async (data: {
    teacherId: string;
    teacherName: string;
    startDate: string;
    endDate?: string;
    reason: string;
  }): Promise<void> => {
    await addDoc(collection(db, "leaves"), {
      ...data,
      endDate: data.endDate || data.startDate,
      status: "pending",
      appliedAt: new Date().toISOString(),
    });
  },
  approve: async (id: string, adminName: string): Promise<void> => {
    await updateDoc(doc(db, "leaves", id), {
      status: "approved",
      reviewedAt: new Date().toISOString(),
      reviewedBy: adminName,
    });
  },
  reject: async (id: string, adminName: string): Promise<void> => {
    await updateDoc(doc(db, "leaves", id), {
      status: "rejected",
      reviewedAt: new Date().toISOString(),
      reviewedBy: adminName,
    });
  },
};
