"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Guard } from "@/lib/auth/guard";
import { useUserRole } from "@/lib/auth/useUserRole";
import { Topbar } from "@/components/Topbar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";

import {
  createOrder,
  deleteOrderAsAdmin,
  listOrdersForAdmin,
} from "@/lib/firestore/orders";
import { listStations, listTrucks, listCisternas } from "@/lib/firestore/config";

const FUEL_TYPES = [
  "DIÉSEL B5 S-50",
  "GASOHOL REGULAR",
  "GASOHOL PREMIUM",
  "GLP",
] as const;

export default function AdminOrdersPage() {
  return (
    <Guard allow={["admin"]}>
      <AdminOrdersInner />
    </Guard>
  );
}

function AdminOrdersInner() {
  const { user, role } = useUserRole();

  const [orders, setOrders] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [trucks, setTrucks] = useState<any[]>([]);
  const [plantas, setPlantas] = useState<any[]>([]);

  // form
  const [plantaId, setPlantaId] = useState("");
  const [truckId, setTruckId] = useState("");
  const [stationId, setStationId] = useState("");
  const [product, setProduct] = useState<string>(FUEL_TYPES[0]); // ✅ select 4 combustibles
  const [litros, setLitros] = useState<number>(1000);
  const [creating, setCreating] = useState(false);

  // presintos (dependen de la cisterna elegida)
  const selectedTruck = useMemo(
    () => trucks.find((t) => t.id === truckId) ?? null,
    [trucks, truckId]
  );

  const nCompart = useMemo(() => {
    const n = Number(selectedTruck?.compartimientosCount ?? 0);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }, [selectedTruck]);

  const [presComp, setPresComp] = useState<string[]>([]);
  const [presExtra, setPresExtra] = useState<string>("");

  useEffect(() => {
    if (!nCompart) {
      setPresComp([]);
      setPresExtra("");
      return;
    }
    setPresComp((prev) => {
      const next = [...prev];
      next.length = nCompart;
      for (let i = 0; i < nCompart; i++) if (typeof next[i] !== "string") next[i] = "";
      return next;
    });
  }, [nCompart]);

  const refresh = async () => {
    const [o, s, t, p] = await Promise.all([
      listOrdersForAdmin(),
      listStations(),
      listTrucks(),
      listCisternas(), // plantas (origen) = cisternas collection
    ]);
    setOrders(o);
    setStations(s);
    setTrucks(t);
    setPlantas(p);
  };

  useEffect(() => {
    refresh();
  }, []);

  const canCreate =
    !!user?.uid && !!plantaId && !!truckId && !!stationId && !!product && Number(litros) > 0;

  const onCreate = async () => {
    if (!user?.uid) return;
    setCreating(true);
    try {
      const presintos =
        nCompart > 0
          ? {
              compartimientos: presComp.map((x) => (x || "").trim() || null),
              extra: (presExtra || "").trim() || null,
            }
          : null;

      await createOrder({
        createdByUid: user.uid,
        cisternaId: plantaId, // planta
        truckId, // cisterna (unidad)
        stationId, // grifo
        product, // ✅ viene del select
        litrosPlanificados: Number(litros),
        presintos,
      });

      // reset parcial
      setLitros(1000);
      setProduct(FUEL_TYPES[0]);
      setPresComp([]);
      setPresExtra("");
      await refresh();
    } finally {
      setCreating(false);
    }
  };

  const stationName = (id: string) => stations.find((s) => s.id === id)?.nombre ?? id;
  const plantaName = (id: string) => plantas.find((p) => p.id === id)?.nombre ?? id;
  const truckName = (id: string) => trucks.find((t) => t.id === id)?.alias ?? id;

  const onDelete = async (orderId: string) => {
    if (!user?.uid) return;
    const ok = confirm("¿Eliminar esta orden? (se borra también la auditoría de eventos)");
    if (!ok) return;
    await deleteOrderAsAdmin(orderId, user.uid);
    await refresh();
  };

  return (
    <div>
      <Topbar role={role} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Órdenes</h1>
          <Button variant="secondary" onClick={refresh}>
            Actualizar
          </Button>
        </div>

        <div className="mt-5 grid gap-4">
          {/* CREAR */}
          <Card className="p-5">
            <h2 className="font-semibold">Crear orden</h2>

            <div className="mt-3 grid gap-3 md:grid-cols-5">
              <div>
                <label className="text-sm">Planta (origen)</label>
                <Select value={plantaId} onChange={(e) => setPlantaId(e.target.value)}>
                  <option value="">Elegir…</option>
                  {plantas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="text-sm">Cisterna</label>
                <Select value={truckId} onChange={(e) => setTruckId(e.target.value)}>
                  <option value="">Elegir…</option>
                  {trucks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.alias}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="text-sm">Estación (grifo)</label>
                <Select value={stationId} onChange={(e) => setStationId(e.target.value)}>
                  <option value="">Elegir…</option>
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} (grifo)
                    </option>
                  ))}
                </Select>
              </div>

              {/* ✅ PRODUCTO SELECT (4 combustibles) */}
              <div>
                <label className="text-sm">Producto</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                >
                  {FUEL_TYPES.map((ft) => (
                    <option key={ft} value={ft}>
                      {ft}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm">Litros</label>
                <Input
                  type="number"
                  value={litros}
                  onChange={(e) => setLitros(Number(e.target.value || 0))}
                />
              </div>
            </div>

            {/* Info de la cisterna elegida */}
            {selectedTruck && (
              <div className="mt-3 text-sm text-slate-600">
                <div>
                  <b>{selectedTruck.alias}</b> — Compartimientos:{" "}
                  <b>{selectedTruck.compartimientosCount ?? "-"}</b> — Capacidad x compart (gal):{" "}
                  <b>{selectedTruck.compartimientoCapacidadGal ?? "-"}</b>
                </div>
              </div>
            )}

            {/* Presintos (se cargan en la orden) */}
            {nCompart > 0 && (
              <div className="mt-4">
                <div className="text-sm font-semibold">Presintos (se guardan en la orden)</div>
                <div className="mt-2 grid gap-3 md:grid-cols-3">
                  {Array.from({ length: nCompart }).map((_, i) => (
                    <Input
                      key={i}
                      placeholder={`Presinto comp. #${i + 1}`}
                      value={presComp[i] ?? ""}
                      onChange={(e) => {
                        const next = [...presComp];
                        next[i] = e.target.value;
                        setPresComp(next);
                      }}
                    />
                  ))}
                  <Input
                    placeholder={`Presinto adicional (#${nCompart + 1})`}
                    value={presExtra}
                    onChange={(e) => setPresExtra(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="mt-4">
              <Button onClick={onCreate} disabled={!canCreate || creating}>
                {creating ? "Creando…" : "Crear orden"}
              </Button>
            </div>
          </Card>

          {/* LISTA */}
          <Card className="p-5">
            <h2 className="font-semibold">Últimas órdenes</h2>

            <div className="mt-3 overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-600">
                    <th className="py-2">Estado</th>
                    <th className="py-2">Producto</th>
                    <th className="py-2">Litros</th>
                    <th className="py-2">Origen</th>
                    <th className="py-2">Cisterna</th>
                    <th className="py-2">Destino</th>
                    <th className="py-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-t">
                      <td className="py-2">{o.status}</td>
                      <td className="py-2">{o.product}</td>
                      <td className="py-2">{o.litrosPlanificados}</td>
                      <td className="py-2">{plantaName(o.cisternaId)}</td>
                      <td className="py-2">{truckName(o.truckId)}</td>
                      <td className="py-2">{stationName(o.stationId)}</td>
                      <td className="py-2 text-right">
                        <div className="inline-flex gap-2">
                          <Link href={`/admin/ordenes/${o.id}`}>
                            <Button variant="secondary">Ver / Editar</Button>
                          </Link>
                          <Button variant="danger" onClick={() => onDelete(o.id)}>
                            Eliminar
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {orders.length === 0 && (
                    <tr>
                      <td className="py-4 text-slate-500" colSpan={7}>
                        Sin órdenes.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
