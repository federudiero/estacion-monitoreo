"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import type { Role } from "@/lib/types";

export function useUserRole() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [stationId, setStationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setRole(null);
        setStationId(null);
        setLoading(false);
        return;
      }
      const snap = await getDoc(doc(db, "users", u.uid));
      const data = snap.exists() ? (snap.data() as any) : null;
      setRole((data?.role as Role) ?? null);
      setStationId((data?.stationId as string) ?? null);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return { user, role, stationId, loading };
}
