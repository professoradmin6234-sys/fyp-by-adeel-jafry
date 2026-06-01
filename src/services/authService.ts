import { auth, db } from "../config/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import type { User } from "../types";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const authService = {
  login: async (email: string, password: string) => {
    const normalizedEmail = normalizeEmail(email);
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const snap = await getDoc(doc(db, "users", cred.user.uid));
    if (!snap.exists()) throw new Error("User profile not found");
    const user = snap.data() as User;

    if (user.role === "teacher" && !user.teacherId) {
      const q = query(
        collection(db, "teachers"),
        where("email", "==", normalizedEmail)
      );
      const teacherSnap = await getDocs(q);
      if (!teacherSnap.empty) {
        const teacherId = teacherSnap.docs[0].id;
        await setDoc(doc(db, "users", cred.user.uid), { ...user, teacherId }, { merge: true });
        return { ...user, teacherId };
      }
    }

    return user;
  },

  signup: async (
    name: string,
    email: string,
    password: string,
    role: "admin" | "teacher" = "admin"
  ) => {
    let teacherId: string | undefined;
    const normalizedEmail = normalizeEmail(email);

    if (role === "teacher") {
      const teacherQuery = query(
        collection(db, "teachers"),
        where("email", "==", normalizedEmail)
      );
      const teacherSnap = await getDocs(teacherQuery);

      if (teacherSnap.empty) {
        throw new Error("Teacher record not found. Ask admin to add you first.");
      }
      teacherId = teacherSnap.docs[0].id;
    }

    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const user: User = {
      uid: cred.user.uid,
      email: normalizeEmail(email),
      name,
      role,
      ...(teacherId ? { teacherId } : {}),
    };

    await setDoc(doc(db, "users", cred.user.uid), user);
    return user;
  },

  logout: () => signOut(auth),

  onAuthChange: (cb: (user: User | null) => void) => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) return cb(null);
      const snap = await getDoc(doc(db, "users", firebaseUser.uid));
      if (!snap.exists()) return cb(null);
      const user = snap.data() as User;

      if (user.role === "teacher" && !user.teacherId) {
        const q = query(
          collection(db, "teachers"),
          where("email", "==", normalizeEmail(firebaseUser.email || ""))
        );
        const tSnap = await getDocs(q);
        if (!tSnap.empty) {
          const teacherId = tSnap.docs[0].id;
          await setDoc(doc(db, "users", firebaseUser.uid), { teacherId }, { merge: true });
          return cb({ ...user, teacherId });
        }
      }

      cb(user);
    });
  },

  getUserByEmail: async (email: string) => {
    const q = query(collection(db, "users"), where("email", "==", normalizeEmail(email)));
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as User);
  },
};
