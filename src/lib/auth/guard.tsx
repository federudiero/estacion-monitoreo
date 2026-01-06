"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserRole } from "./useUserRole";
import type { Role } from "@/lib/types";

export function Guard({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { user, role, loading } = useUserRole();
  const r = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) r.replace("/login");
    else if (!role || !allow.includes(role)) r.replace("/");
  }, [user, role, loading, r, allow]);

  if (loading) return <div className="p-6">Cargando…</div>;
  if (!user) return null;
  if (!role || !allow.includes(role)) return null;
  return <>{children}</>;
}
