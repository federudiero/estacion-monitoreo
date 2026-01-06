"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase/client";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const r = useRouter();
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onLogin = async () => {
    setErr(null);
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
      r.replace("/");
    } catch (e: any) {
      setErr(e?.message ?? "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card className="p-6">
        <h1 className="text-xl font-semibold">Login</h1>
        <p className="mt-1 text-sm text-slate-600">Ingresá con email y contraseña.</p>

        <div className="mt-5 space-y-3">
          <div>
            <label className="text-sm text-slate-700">Email</label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@empresa.com" />
          </div>
          <div>
            <label className="text-sm text-slate-700">Contraseña</label>
            <Input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" />
          </div>
          {err && <div className="text-sm text-red-600">{err}</div>}
          <Button onClick={onLogin} disabled={loading || !email || !pass}>
            {loading ? "Ingresando…" : "Ingresar"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
