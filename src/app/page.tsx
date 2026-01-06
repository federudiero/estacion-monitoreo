"use client";

import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useUserRole } from "@/lib/auth/useUserRole";
import { Topbar } from "@/components/Topbar";

export default function HomePage() {
  const { user, role, loading } = useUserRole();

  return (
    <div>
      <Topbar role={role} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 animate-fade-in-up">
          <h1 className="text-2xl font-semibold">Sistema de Control de Despacho</h1>
         
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5 animate-fade-in-up">
            <h2 className="text-lg font-semibold">Ingresar</h2>
            <p className="mt-1 text-slate-600 text-sm">Accedé con tu usuario.</p>
            <div className="mt-4">
              <Link href="/login">
                <Button>Ir a Login</Button>
              </Link>
            </div>
          </Card>

          <Card className="p-5 animate-fade-in-up">
            <h2 className="text-lg font-semibold">crear Admin</h2>
            <p className="mt-1 text-slate-600 text-sm">
              Pantalla para crear el primer admin 
            </p>
            <div className="mt-4">
              <Link href="/admin/bootstrap">
                <Button variant="secondary">Abrir</Button>
              </Link>
            </div>
          </Card>
        </div>

        {!loading && user && role && (
          <div className="mt-6 text-sm text-slate-600">
            Sesión: <span className="font-medium">{user.email}</span> · Rol:{" "}
            <span className="font-medium">{role}</span>
          </div>
        )}
      </div>
    </div>
  );
}
