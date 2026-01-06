"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Guard } from "@/lib/auth/guard";
import { Topbar } from "@/components/Topbar";
import { useUserRole } from "@/lib/auth/useUserRole";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { doc, orderBy, query, collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { toIso } from "@/lib/firestore/common";

import { listStations, listTrucks, listCisternas } from "@/lib/firestore/config";
import { deleteOrderAsAdmin, updateOrderAsAdmin } from "@/lib/firestore/orders";

const FUEL_TYPES = [
  "DIÉSEL B5 S-50",
  "GASOHOL REGULAR",
  "GASOHOL PREMIUM",
  "GLP",
] as const;

export default function AdminOrderDetailPage() {
  return (
    <Guard allow={["admin"]}>
      <Inner />
    </Guard>
  );
}

function Inner() {
  const router = useRouter();
  const { user, role } = useUserRole();
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [order, setOrder] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);

  const [stations, setStations] = useState<any[]>([]);
  const [trucks, setTrucks] = useState<any[]>([]);
  const [plantas, setPlantas] = useState<any[]>([]);

  // form edit
  const [plantaId, setPlantaId] = useState("");
  const [truckId, setTruckId] = useState("");
  const [stationId, setStationId] = useState("");
  const [product, setProduct] = useState<string>(FUEL_TYPES[0]);
  const [litros, setLitros] = useState<number>(0);

  const [presComp, setPresComp] = useState<string[]>([]);
  const [presExtra, setPresExtra] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    (async () => {
      const [s, t, p] = await Promise.all([listStations(), listTrucks(), listCisternas()]);
      setStations(s);
      setTrucks(t);
      setPlantas(p);
    })();
  }, []);

  useEffect(() => {
    if (!id) return;

    const unsub = onSnapshot(doc(db, "orders", id), (snap) => {
      const o = snap.exists() ? { id: snap.id, ...(snap.data() as any) } : null;
      setOrder(o);

      if (o) {
        setPlantaId(o.cisternaId ?? "");
        setTruckId(o.truckId ?? "");
        setStationId(o.stationId ?? "");

        const incomingProd = String(o.product ?? "");
        setProduct(incomingProd || FUEL_TYPES[0]);

        setLitros(Number(o.litrosPlanificados ?? 0));

        const comp = Array.isArray(o.presintos?.compartimientos)
          ? (o.presintos.compartimientos as any[]).map((x) => String(x ?? ""))
          : [];
        setPresComp(comp);
        setPresExtra(String(o.presintos?.extra ?? ""));
      }
    });

    const unsub2 = onSnapshot(
      query(collection(db, "orders", id, "events"), orderBy("ts", "desc")),
      (snap) => setEvents(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })))
    );

    return () => {
      unsub();
      unsub2();
    };
  }, [id]);

  const selectedTruck = useMemo(
    () => trucks.find((t) => t.id === truckId) ?? null,
    [trucks, truckId]
  );

  const nCompart = useMemo(() => {
    const n = Number(selectedTruck?.compartimientosCount ?? 0);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }, [selectedTruck]);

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

  const canEdit = !!user?.uid && !!order && !order.auditLocked;

  const onSave = async () => {
    if (!id || !user?.uid) return;
    setSaving(true);
    try {
      const presintos =
        nCompart > 0
          ? {
              compartimientos: presComp.map((x) => (x || "").trim() || null),
              extra: (presExtra || "").trim() || null,
            }
          : null;

      await updateOrderAsAdmin(id, user.uid, {
        cisternaId: plantaId,
        truckId,
        stationId,
        product,
        litrosPlanificados: Number(litros),
        presintos,
      });
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!id || !user?.uid) return;
    const ok = confirm("¿Eliminar esta orden? (se borra también la auditoría de events)");
    if (!ok) return;

    setDeleting(true);
    try {
      await deleteOrderAsAdmin(id, user.uid);
      router.push("/admin/ordenes");
    } finally {
      setDeleting(false);
    }
  };

  const plantaName = (pid: string) => plantas.find((p) => p.id === pid)?.nombre ?? pid;
  const stationName = (sid: string) => stations.find((s) => s.id === sid)?.nombre ?? sid;
  const truckName = (tid: string) => trucks.find((t) => t.id === tid)?.alias ?? tid;

  return (
    <div>
      <Topbar role={role} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Orden {id}</h1>
            {order?.auditLocked && (
              <div className="mt-1 text-sm text-amber-700">
                Orden bloqueada (auditLocked). No se puede editar.
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={onSave} disabled={!canEdit || saving}>
              {saving ? "Guardando…" : "Guardar cambios"}
            </Button>
            <Button variant="danger" onClick={onDelete} disabled={!user?.uid || deleting}>
              {deleting ? "Eliminando…" : "Eliminar orden"}
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-semibold">Editar</h2>

            {order ? (
              <div className="mt-3 space-y-3 text-sm">
                <div>
                  <label className="text-sm">Planta (origen)</label>
                  <Select value={plantaId} onChange={(e) => setPlantaId(e.target.value)} disabled={!canEdit}>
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
                  <Select value={truckId} onChange={(e) => setTruckId(e.target.value)} disabled={!canEdit}>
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
                  <Select value={stationId} onChange={(e) => setStationId(e.target.value)} disabled={!canEdit}>
                    <option value="">Elegir…</option>
                    {stations.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre} (grifo)
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="text-sm">Producto</label>
                    {/* ✅ SELECT NATIVO: siempre funciona */}
                    <select
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={product}
                      onChange={(e) => setProduct(e.target.value)}
                      disabled={!canEdit}
                    >
                      {FUEL_TYPES.map((ft) => (
                        <option key={ft} value={ft}>
                          {ft}
                        </option>
                      ))}
                      {!FUEL_TYPES.includes(product as any) && product && (
                        <option value={product}>{product}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm">Litros planificados</label>
                    <Input
                      type="number"
                      value={litros}
                      onChange={(e) => setLitros(Number(e.target.value || 0))}
                      disabled={!canEdit}
                    />
                  </div>
                </div>

                {selectedTruck && (
                  <div className="rounded-xl border border-slate-200 p-3 text-slate-700">
                    <div className="font-medium">{selectedTruck.alias}</div>
                    <div className="text-sm">
                      Compartimientos: <b>{selectedTruck.compartimientosCount ?? "-"}</b> — Capacidad x compart (gal):{" "}
                      <b>{selectedTruck.compartimientoCapacidadGal ?? "-"}</b>
                    </div>
                  </div>
                )}

                {nCompart > 0 && (
                  <div>
                    <div className="font-semibold">Presintos</div>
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
                          disabled={!canEdit}
                        />
                      ))}
                      <Input
                        placeholder={`Presinto adicional (#${nCompart + 1})`}
                        value={presExtra}
                        onChange={(e) => setPresExtra(e.target.value)}
                        disabled={!canEdit}
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 text-xs text-slate-500">
                  Creada: {toIso(order.createdAt) ?? "-"} — Estado: <b>{order.status}</b>
                </div>
              </div>
            ) : (
              <div className="mt-3 text-sm text-slate-600">Cargando…</div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold">Resumen</h2>
            {order ? (
              <div className="mt-3 space-y-2 text-sm">
                <div>
                  <span className="text-slate-600">Origen:</span> <b>{plantaName(order.cisternaId)}</b>
                </div>
                <div>
                  <span className="text-slate-600">Cisterna:</span> <b>{truckName(order.truckId)}</b>
                </div>
                <div>
                  <span className="text-slate-600">Destino:</span> <b>{stationName(order.stationId)}</b>
                </div>

                <div className="pt-2">
                  <div className="font-semibold">Presintos guardados</div>
                  <div className="mt-1">
                    <span className="text-slate-600">Extra:</span> {order.presintos?.extra ?? "-"}
                  </div>
                  <div className="mt-1">
                    <span className="text-slate-600">Compartimientos:</span>{" "}
                    {Array.isArray(order.presintos?.compartimientos)
                      ? (order.presintos.compartimientos as any[]).map((p: any, i: number) => (
                          <span
                            key={i}
                            className="ml-1 inline-flex rounded border border-slate-200 px-2 py-0.5 text-xs"
                          >
                            {i + 1}: {p ?? "-"}
                          </span>
                        ))
                      : "-"}
                  </div>
                </div>

                <div className="pt-2 text-xs text-slate-500">
                  Salida: {toIso(order.departureAt) ?? "-"} — Llegada: {toIso(order.arrivalAt) ?? "-"} — Cierre:{" "}
                  {toIso(order.closedAt) ?? "-"}
                </div>
              </div>
            ) : (
              <div className="mt-3 text-sm text-slate-600">Cargando…</div>
            )}
          </Card>

          <Card className="p-5 md:col-span-2">
            <h2 className="font-semibold">Eventos (auditoría)</h2>
            <div className="mt-3 space-y-2 text-sm max-h-[420px] overflow-auto">
              {events.map((e) => (
                <div key={e.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{e.type}</div>
                    <div className="text-slate-600">{toIso(e.ts) ?? "-"}</div>
                  </div>
                  <div className="text-slate-600">by: {e.by}</div>
                </div>
              ))}
              {events.length === 0 && <div className="text-slate-600">Sin eventos.</div>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
