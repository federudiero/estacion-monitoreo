import { Timestamp } from "firebase/firestore";

export const nowIso = () => new Date().toISOString();

export const toIso = (t: Timestamp | Date | string | null | undefined) => {
  if (!t) return null;
  if (typeof t === "string") return t;
  // Timestamp
  // @ts-ignore
  if (typeof (t as any).toDate === "function") return (t as any).toDate().toISOString();
  return (t as Date).toISOString();
};
