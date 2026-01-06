"use client";

import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { upsertUser } from "@/lib/firestore/config";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import Link from "next/link";

export default function BootstrapAdminPage() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const create = async () => {
    setErr(null);
    setMsg(null);
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await upsertUser(cred.user.uid, { role: "admin", name: name || null, email });
      setMsg("Admin creado. Ya podés ir a Login.");
    } catch (e: any) {
      setErr(e?.message ?? "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card className="p-6">
        <h1 className="text-xl font-semibold">Bootstrap Admin</h1>
        <p className="mt-1 text-sm text-slate-600">
          Usalo para crear el primer admin en Firebase Auth + users/{`{uid}`}.
        </p>

        <div className="mt-5 space-y-3">
          <div>
            <label className="text-sm text-slate-700">Nombre</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Administrador" />
          </div>
          <div>
            <label className="text-sm text-slate-700">Email</label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@empresa.com" />
          </div>
          <div>
            <label className="text-sm text-slate-700">Contraseña</label>
            <Input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="mínimo 6 caracteres" />
          </div>

          {err && <div className="text-sm text-red-600">{err}</div>}
          {msg && <div className="text-sm text-green-700">{msg}</div>}

          <div className="flex items-center gap-2">
            <Button onClick={create} disabled={loading || !email || pass.length < 6}>
              {loading ? "Creando…" : "Crear admin"}
            </Button>
            <Link href="/login" className="text-sm text-slate-700 underline">Ir a Login</Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
