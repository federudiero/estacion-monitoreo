"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Guard } from "@/lib/auth/guard";
import { Topbar } from "@/components/Topbar";
import { useUserRole } from "@/lib/auth/useUserRole";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { getOrder, closeOrderAsStation } from "@/lib/firestore/orders";

export default function EstacionOrdenDetallePage() {
  return (
    <Guard allow={["estacion"]}>
      <Inner />
    </Guard>
  );
}

function Inner() {
  const { role } = useUserRole();
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [order, setOrder] = useState<any>(null);
  const [litrosRecibidos, setLitrosRecibidos] = useState("");
  const [tanque, setTanque] = useState("");
  const [antes, setAntes] = useState("");
  const [despues, setDespues] = useState("");
  const [obs, setObs] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const refresh = async () => {
    if (!id) return;
    const o = await getOrder(id);
    setOrder(o);
  };

  useEffect(() => { refresh(); }, [id]);

  const canClose = order && order.status !== "cerrado" && Number(litrosRecibidos) > 0;

  const onClose = async () => {
    if (!id) return;
    setSaving(true);
    setErr(null); setMsg(null);
    try {
      await closeOrderAsStation(id, {
        litrosRecibidos: Number(litrosRecibidos),
        tanque: tanque || undefined,
        medicionAntes: antes ? Number(antes) : undefined,
        medicionDespues: despues ? Number(despues) : undefined,
        observaciones: obs || undefined,
      });
      setMsg("Orden cerrada.");
      await refresh();
    } catch (e: any) {
      setErr(e?.message ?? "Error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Topbar role={role} />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Orden {id}</h1>

        <Card className="mt-5 p-5">
          {order ? (
            <div className="text-sm space-y-2">
              <div><span className="text-slate-600">Estado:</span> <b>{order.status}</b></div>
              <div><span className="text-slate-600">Producto:</span> {order.product}</div>
              <div><span className="text-slate-600">Litros planificados:</span> {order.litrosPlanificados}</div>
              <div className="pt-3 font-semibold">Control de descarga</div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="text-sm text-slate-700">Litros recibidos</label>
                  <Input value={litrosRecibidos} onChange={(e) => setLitrosRecibidos(e.target.value)} type="number" />
                </div>
                <div>
                  <label className="text-sm text-slate-700">Tanque</label>
                  <Input value={tanque} onChange={(e) => setTanque(e.target.value)} placeholder="Tanque 1" />
                </div>
                <div>
                  <label className="text-sm text-slate-700">Medición antes</label>
                  <Input value={antes} onChange={(e) => setAntes(e.target.value)} type="number" />
                </div>
                <div>
                  <label className="text-sm text-slate-700">Medición después</label>
                  <Input value={despues} onChange={(e) => setDespues(e.target.value)} type="number" />
                </div>
                <div className="md:col-span-2">
                  <label className="text-sm text-slate-700">Observaciones</label>
                  <Input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="..." />
                </div>
              </div>

              {err && <div className="text-red-600">{err}</div>}
              {msg && <div className="text-green-700">{msg}</div>}

              <div className="mt-3">
                <Button onClick={onClose} disabled={!canClose || saving}>
                  {saving ? "Cerrando…" : "Cerrar orden"}
                </Button>
                {order.status === "cerrado" && (
                  <div className="mt-2 text-slate-600">
                    Cerrada. Diferencia: <b>{order.diffLitros ?? "-"}</b>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-slate-600 text-sm">Cargando…</div>
          )}
        </Card>
      </div>
    </div>
  );
}
