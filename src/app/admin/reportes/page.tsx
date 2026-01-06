"use client";

import { Guard } from "@/lib/auth/guard";
import { Topbar } from "@/components/Topbar";
import { useUserRole } from "@/lib/auth/useUserRole";
import { Card } from "@/components/ui/Card";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { listStations, listTrucks, listCisternas } from "@/lib/firestore/config";

export default function AdminReportesPage() {
  return (
    <Guard allow={["admin"]}>
      <Inner />
    </Guard>
  );
}

function Inner() {
  const { role } = useUserRole();

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [stations, setStations] = useState<any[]>([]);
  const [trucks, setTrucks] = useState<any[]>([]);
  const [cisternas, setCisternas] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const [s, t, c] = await Promise.all([listStations(), listTrucks(), listCisternas()]);
      setStations(s);
      setTrucks(t);
      setCisternas(c);
    })();
  }, []);

  const stationName = (id: string) => stations.find((s) => s.id === id)?.nombre ?? id;
  const truckName = (id: string) => trucks.find((t) => t.id === id)?.alias ?? id;
  const cisternaName = (id: string) => cisternas.find((c) => c.id === id)?.nombre ?? id;

  const run = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, "orders"), orderBy("createdAt", "desc")));
      const data = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));

      const f = from ? new Date(from).getTime() : -Infinity;
      const t = to ? new Date(to).getTime() : Infinity;

      const filtered = data.filter((o) => {
        const dt = o.createdAt?.toDate?.()?.getTime?.() ?? 0;
        return dt >= f && dt <= t;
      });

      setRows(filtered);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Topbar role={role} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Reportes</h1>
        <p className="mt-1 text-slate-600 text-sm">Filtros básicos (mejorable con índices y agregaciones).</p>

        <Card className="mt-5 p-5">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="text-sm text-slate-700">Desde (YYYY-MM-DD)</label>
              <Input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="2025-12-01" />
            </div>
            <div>
              <label className="text-sm text-slate-700">Hasta (YYYY-MM-DD)</label>
              <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder="2025-12-15" />
            </div>
            <div className="flex items-end">
              <Button onClick={run} disabled={loading}>{loading ? "Generando…" : "Generar"}</Button>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-slate-600">
                <tr>
                  <th className="py-2">Orden</th>
                  <th className="py-2">Estado</th>
                  <th className="py-2">Producto</th>
                  <th className="py-2">Litros</th>
                  <th className="py-2">Origen</th>
                  <th className="py-2">Camión</th>
                  <th className="py-2">Destino</th>
                  <th className="py-2">Recibidos</th>
                  <th className="py-2">Dif</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className="border-t border-slate-100">
                    <td className="py-2">{o.id}</td>
                    <td className="py-2">{o.status}</td>
                    <td className="py-2">{o.product}</td>
                    <td className="py-2">{o.litrosPlanificados}</td>
                    <td className="py-2">{o.cisternaId ? cisternaName(o.cisternaId) : "-"}</td>
                    <td className="py-2">{o.truckId ? truckName(o.truckId) : "-"}</td>
                    <td className="py-2">{o.stationId ? stationName(o.stationId) : "-"}</td>
                    <td className="py-2">{o.litrosRecibidos ?? "-"}</td>
                    <td className="py-2">{o.diffLitros ?? "-"}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={9} className="py-4 text-slate-500">Sin datos.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
