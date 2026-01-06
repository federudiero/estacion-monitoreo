"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase/client";

const NavLink = ({ href, label }: { href: string; label: string }) => {
  const p = usePathname();
  const active = p?.startsWith(href);
  return (
    <Link
      href={href}
      className={[
        "rounded-xl px-3 py-2 text-sm transition",
        active ? "bg-slate-900 text-white" : "hover:bg-slate-100 text-slate-900",
      ].join(" ")}
    >
      {label}
    </Link>
  );
};

export function Topbar({ role }: { role: "admin" | "estacion" | null }) {
  return (
    <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/70 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold">Control de Despacho</Link>

        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <NavLink href="/admin/ordenes" label="Órdenes" />
              <NavLink href="/admin/monitoreo" label="Monitoreo" />
              <NavLink href="/admin/reportes" label="Reportes" />
              <NavLink href="/admin/config" label="Config" />
            </>
          )}
          {role === "estacion" && (
            <>
              <NavLink href="/estacion/ordenes" label="Órdenes" />
            </>
          )}

          <button
            onClick={() => signOut(auth)}
            className="ml-2 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
            title="Salir"
          >
            <LogOut size={16} />
            Salir
          </button>
        </div>
      </div>
    </div>
  );
}
