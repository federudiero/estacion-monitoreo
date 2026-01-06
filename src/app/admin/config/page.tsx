"use client";

import { Guard } from "@/lib/auth/guard";
import { Topbar } from "@/components/Topbar";
import { useUserRole } from "@/lib/auth/useUserRole";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { useEffect, useMemo, useState } from "react";

// ✅ Seed import
import { importSeedConfigToFirestore } from "../../../lib/firestore/seedImport"; // ajustá si tu ruta es otra

import {
  // stations
  createStation,
  listStations,
  updateStation,
  deleteStation,

  // trucks
  createTruck,
  listTrucks,
  updateTruck,
  deleteTruck,

  // plantas
  createCisterna,
  listCisternas,
  updateCisterna,
  deleteCisterna,

  // drivers
  createDriver,
  listDrivers,
  updateDriver,
  deleteDriver,
} from "@/lib/firestore/config";

type AnyRec = Record<string, any>;

export default function AdminConfigPage() {
  return (
    <Guard allow={["admin"]}>
      <Inner />
    </Guard>
  );
}

function Inner() {
  const { role } = useUserRole();

  const [stations, setStations] = useState<any[]>([]);
  const [trucks, setTrucks] = useState<any[]>([]);
  const [plantas, setPlantas] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);

  const refresh = async () => {
    const [s, t, p, d] = await Promise.all([
      listStations(),
      listTrucks(),
      listCisternas(),
      listDrivers(),
    ]);
    setStations(s);
    setTrucks(t);
    setPlantas(p);
    setDrivers(d);
  };

  useEffect(() => {
    refresh();
  }, []);

  // ✅ Seed UI
  const [seeding, setSeeding] = useState(false);

  const runSeed = async () => {
    if (
      !confirm(
        "¿Importar seed a Firestore? (crea/actualiza estaciones, plantas y conductores)"
      )
    )
      return;

    setSeeding(true);
    try {
      const res = await importSeedConfigToFirestore();
      alert(`OK ✅ Seed importado. Total items: ${res.total}`);
      await refresh();
    } catch (e: any) {
      console.error(e);
      alert(`Error importando seed: ${e?.message || e}`);
    } finally {
      setSeeding(false);
    }
  };

  // =====================
  // FORM PLANTAS (cisternas)
  // =====================
  const [plName, setPlName] = useState("");
  const [plRazon, setPlRazon] = useState("");
  const [plActCod, setPlActCod] = useState(""); // "040"
  const [plActNom, setPlActNom] = useState("");
  const [plReg, setPlReg] = useState("");
  const [plFechaEmi, setPlFechaEmi] = useState(""); // YYYY-MM-DD
  const [plUbigeoTxt, setPlUbigeoTxt] = useState("");
  const [plAddr, setPlAddr] = useState("");
  const [plLat, setPlLat] = useState("");
  const [plLng, setPlLng] = useState("");
  const [plRad, setPlRad] = useState("");
  const [plActiva, setPlActiva] = useState(true);

  // =====================
  // FORM STATIONS
  // =====================
  const [stName, setStName] = useState("");
  const [stRazon, setStRazon] = useState("");
  const [stActCod, setStActCod] = useState(""); // "050" / "056"
  const [stActNom, setStActNom] = useState("");
  const [stReg, setStReg] = useState("");
  const [stFechaEmi, setStFechaEmi] = useState("");
  const [stUbigeoTxt, setStUbigeoTxt] = useState("");
  const [stAddr, setStAddr] = useState("");
  const [stLat, setStLat] = useState("");
  const [stLng, setStLng] = useState("");
  const [stRad, setStRad] = useState("");
  const [stActiva, setStActiva] = useState(true);

  // =====================
  // FORM TRUCKS
  // =====================
  const [trAlias, setTrAlias] = useState("");
  const [trPat, setTrPat] = useState("");
  const [trGpsId, setTrGpsId] = useState("");

  const [trCompartCount, setTrCompartCount] = useState<string>("");
  const [trCapGal, setTrCapGal] = useState<string>("");

  const [trDriverId, setTrDriverId] = useState<string>(""); // asignación

  const nCompartForm = useMemo(() => {
    const n = Number(trCompartCount || 0);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }, [trCompartCount]);

  // =====================
  // FORM DRIVERS
  // =====================
  const [drName, setDrName] = useState("");
  const [drTipo, setDrTipo] = useState<"CISTERNA" | "LECHERA">("CISTERNA");
  const [drSede, setDrSede] = useState("PIURA");
  const [drDni, setDrDni] = useState("");
  const [drTel, setDrTel] = useState("");
  const [drLic, setDrLic] = useState("");
  const [drActivo, setDrActivo] = useState(true);

  // =====================
  // CREATE
  // =====================
  const addPlanta = async () => {
    await createCisterna({
      nombre: plName,
      razonSocial: plRazon || null,
      actividadCodigo: plActCod || null,
      actividadNombre: plActNom || null,
      nroRegistro: plReg || null,
      fechaEmision: plFechaEmi || null,
      ubigeoTexto: plUbigeoTxt || null,
      direccion: plAddr || null,
      centerLat: plLat ? Number(plLat) : undefined,
      centerLng: plLng ? Number(plLng) : undefined,
      radiusM: plRad ? Number(plRad) : undefined,
      activa: plActiva,
    });

    setPlName("");
    setPlRazon("");
    setPlActCod("");
    setPlActNom("");
    setPlReg("");
    setPlFechaEmi("");
    setPlUbigeoTxt("");
    setPlAddr("");
    setPlLat("");
    setPlLng("");
    setPlRad("");
    setPlActiva(true);

    refresh();
  };

  const addStation = async () => {
    await createStation({
      nombre: stName,
      razonSocial: stRazon || null,
      actividadCodigo: stActCod || null,
      actividadNombre: stActNom || null,
      nroRegistro: stReg || null,
      fechaEmision: stFechaEmi || null,
      ubigeoTexto: stUbigeoTxt || null,
      direccion: stAddr || null,
      centerLat: stLat ? Number(stLat) : undefined,
      centerLng: stLng ? Number(stLng) : undefined,
      radiusM: stRad ? Number(stRad) : undefined,
      activa: stActiva,
    });

    setStName("");
    setStRazon("");
    setStActCod("");
    setStActNom("");
    setStReg("");
    setStFechaEmi("");
    setStUbigeoTxt("");
    setStAddr("");
    setStLat("");
    setStLng("");
    setStRad("");
    setStActiva(true);

    refresh();
  };

  const addTruck = async () => {
    const capNum = trCapGal ? Number(trCapGal) : null;
    const drv = drivers.find((d) => d.id === trDriverId) ?? null;

    await createTruck({
      alias: trAlias,
      patente: trPat || null,
      gpsProviderId: trGpsId || null,

      compartimientosCount: nCompartForm || null,
      compartimientoCapacidadGal: Number.isFinite(capNum as any) ? capNum : null,

      driverId: trDriverId || null,
      tipoUnidad: drv?.tipoUnidad ?? null,
      sede: drv?.sede ?? null,
    });

    setTrAlias("");
    setTrPat("");
    setTrGpsId("");
    setTrCompartCount("");
    setTrCapGal("");
    setTrDriverId("");

    refresh();
  };

  const addDriver = async () => {
    await createDriver({
      nombreCompleto: drName,
      tipoUnidad: drTipo,
      sede: drSede,
      dni: drDni || null,
      telefono: drTel || null,
      licencia: drLic || null,
      activo: drActivo,
    });

    setDrName("");
    setDrTipo("CISTERNA");
    setDrSede("PIURA");
    setDrDni("");
    setDrTel("");
    setDrLic("");
    setDrActivo(true);

    refresh();
  };

  return (
    <div>
      <Topbar role={role} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Configuración</h1>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={refresh} disabled={seeding}>
              Actualizar
            </Button>

            <Button onClick={runSeed} disabled={seeding}>
              {seeding ? "Importando seed…" : "Importar seed"}
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {/* ================= PLANTAS ================= */}
          <Card className="p-5">
            <h2 className="font-semibold">Plantas (origen)</h2>

            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="text-sm">Nombre (interno)</label>
                <Input value={plName} onChange={(e) => setPlName(e.target.value)} />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm">Razón Social</label>
                <Input value={plRazon} onChange={(e) => setPlRazon(e.target.value)} />
              </div>

              <Input
                placeholder="Actividad Código (ej 040)"
                value={plActCod}
                onChange={(e) => setPlActCod(e.target.value)}
              />
              <Input
                placeholder="Actividad Nombre"
                value={plActNom}
                onChange={(e) => setPlActNom(e.target.value)}
              />

              <Input
                placeholder="Nro Registro"
                value={plReg}
                onChange={(e) => setPlReg(e.target.value)}
              />
              <Input type="date" value={plFechaEmi} onChange={(e) => setPlFechaEmi(e.target.value)} />

              <div className="md:col-span-2">
                <label className="text-sm">Ubigeo (texto)</label>
                <Input
                  placeholder="PIURA / TALARA / PARIÑAS"
                  value={plUbigeoTxt}
                  onChange={(e) => setPlUbigeoTxt(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm">Dirección</label>
                <Input value={plAddr} onChange={(e) => setPlAddr(e.target.value)} />
              </div>

              <Input placeholder="Lat" value={plLat} onChange={(e) => setPlLat(e.target.value)} />
              <Input placeholder="Lng" value={plLng} onChange={(e) => setPlLng(e.target.value)} />

              <div className="md:col-span-2">
                <Input placeholder="Radio (m)" value={plRad} onChange={(e) => setPlRad(e.target.value)} />
              </div>

              <div className="md:col-span-2 flex items-center gap-2">
                <input type="checkbox" checked={plActiva} onChange={(e) => setPlActiva(e.target.checked)} />
                <span className="text-sm">Activa</span>
              </div>
            </div>

            <div className="mt-4">
              <Button onClick={addPlanta} disabled={!plName || seeding}>
                Agregar planta
              </Button>
            </div>

            {/* ✅ lista compacta + modal */}
            <PlantaListWithModal plantas={plantas} onSaved={refresh} onDeleted={refresh} />
          </Card>

          {/* ================= STATIONS ================= */}
          <Card className="p-5">
            <h2 className="font-semibold">Estaciones (grifo)</h2>

            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="text-sm">Nombre (interno)</label>
                <Input value={stName} onChange={(e) => setStName(e.target.value)} />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm">Razón Social</label>
                <Input value={stRazon} onChange={(e) => setStRazon(e.target.value)} />
              </div>

              <Input
                placeholder="Actividad Código (ej 050/056)"
                value={stActCod}
                onChange={(e) => setStActCod(e.target.value)}
              />
              <Input
                placeholder="Actividad Nombre"
                value={stActNom}
                onChange={(e) => setStActNom(e.target.value)}
              />

              <Input
                placeholder="Nro Registro"
                value={stReg}
                onChange={(e) => setStReg(e.target.value)}
              />
              <Input type="date" value={stFechaEmi} onChange={(e) => setStFechaEmi(e.target.value)} />

              <div className="md:col-span-2">
                <label className="text-sm">Ubigeo (texto)</label>
                <Input
                  placeholder="PIURA / PIURA / CATACAOS"
                  value={stUbigeoTxt}
                  onChange={(e) => setStUbigeoTxt(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm">Dirección</label>
                <Input value={stAddr} onChange={(e) => setStAddr(e.target.value)} />
              </div>

              <Input placeholder="Lat" value={stLat} onChange={(e) => setStLat(e.target.value)} />
              <Input placeholder="Lng" value={stLng} onChange={(e) => setStLng(e.target.value)} />

              <div className="md:col-span-2">
                <Input placeholder="Radio (m)" value={stRad} onChange={(e) => setStRad(e.target.value)} />
              </div>

              <div className="md:col-span-2 flex items-center gap-2">
                <input type="checkbox" checked={stActiva} onChange={(e) => setStActiva(e.target.checked)} />
                <span className="text-sm">Activa</span>
              </div>
            </div>

            <div className="mt-4">
              <Button onClick={addStation} disabled={!stName || seeding}>
                Agregar estación
              </Button>
            </div>

            {/* ✅ lista compacta + modal */}
            <StationListWithModal stations={stations} onSaved={refresh} onDeleted={refresh} />
          </Card>

          {/* ================= DRIVERS ================= */}
          <Card className="p-5 md:col-span-2">
            <h2 className="font-semibold">Conductores</h2>

            <div className="mt-3 grid gap-3 md:grid-cols-4">
              <div className="md:col-span-2">
                <Input
                  placeholder="Nombre completo"
                  value={drName}
                  onChange={(e) => setDrName(e.target.value)}
                />
              </div>

              <Select value={drTipo} onChange={(e) => setDrTipo(e.target.value as any)}>
                <option value="CISTERNA">CONDUCTOR CISTERNA</option>
                <option value="LECHERA">CONDUCTOR LECHERA</option>
              </Select>

              <Input
                placeholder="Sede (PIURA/TALARA/LIMA...)"
                value={drSede}
                onChange={(e) => setDrSede(e.target.value)}
              />

              <Input placeholder="DNI (opcional)" value={drDni} onChange={(e) => setDrDni(e.target.value)} />
              <Input placeholder="Teléfono (opcional)" value={drTel} onChange={(e) => setDrTel(e.target.value)} />
              <Input placeholder="Licencia (opcional)" value={drLic} onChange={(e) => setDrLic(e.target.value)} />

              <div className="flex items-center gap-2 md:col-span-4">
                <input type="checkbox" checked={drActivo} onChange={(e) => setDrActivo(e.target.checked)} />
                <span className="text-sm">Activo</span>
              </div>
            </div>

            <div className="mt-4">
              <Button onClick={addDriver} disabled={!drName || seeding}>
                Agregar conductor
              </Button>
            </div>

            {/* ✅ lista compacta + modal */}
            <DriverListWithModal drivers={drivers} onSaved={refresh} onDeleted={refresh} />
          </Card>

          {/* ================= TRUCKS ================= */}
          <Card className="p-5 md:col-span-2">
            <h2 className="font-semibold">Cisternas (unidades / camiones)</h2>

            <div className="mt-3 grid gap-3 md:grid-cols-4">
              <Input placeholder="Alias" value={trAlias} onChange={(e) => setTrAlias(e.target.value)} />
              <Input placeholder="Patente" value={trPat} onChange={(e) => setTrPat(e.target.value)} />
              <Input placeholder="GPS ID" value={trGpsId} onChange={(e) => setTrGpsId(e.target.value)} />

              <Select value={trDriverId} onChange={(e) => setTrDriverId(e.target.value)}>
                <option value="">(sin conductor)</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nombreCompleto} — {d.tipoUnidad} — {d.sede}
                  </option>
                ))}
              </Select>
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <Input
                placeholder="Compartimientos (N)"
                type="number"
                value={trCompartCount}
                onChange={(e) => setTrCompartCount(e.target.value)}
              />
              <Input
                placeholder="Capacidad x compart. (gal)"
                type="number"
                value={trCapGal}
                onChange={(e) => setTrCapGal(e.target.value)}
              />
              <div />
            </div>

            <div className="mt-4">
              <Button onClick={addTruck} disabled={!trAlias || seeding}>
                Agregar cisterna
              </Button>
            </div>

            {/* ✅ lista compacta + modal */}
            <TruckListWithModal trucks={trucks} drivers={drivers} onSaved={refresh} onDeleted={refresh} />
          </Card>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   MODAL genérico
========================================================= */
function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title?: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="w-full max-w-3xl rounded-lg bg-white shadow-xl">
          <div className="flex items-center justify-between border-b p-4">
            <div className="font-semibold">{title || "Detalle"}</div>
            <button
              className="rounded px-2 py-1 text-sm hover:bg-slate-100"
              onClick={onClose}
            >
              Cerrar ✕
            </button>
          </div>
          <div className="p-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   LISTAS compactas + modales (Plantas / Stations / Drivers / Trucks)
========================================================= */
function ListBox({
  placeholder,
  value,
  onChange,
  countText,
}: {
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  countText: string;
}) {
  return (
    <div className="mt-4">
      <div className="flex items-center gap-2">
        <Input
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <div className="text-xs text-slate-500 whitespace-nowrap">{countText}</div>
      </div>
    </div>
  );
}

function ScrollList({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mt-3 max-h-[360px] overflow-auto rounded border">
      {children}
    </div>
  );
}

/* ------------------- PLANTAS ------------------- */
function PlantaListWithModal({
  plantas,
  onSaved,
  onDeleted,
}: {
  plantas: AnyRec[];
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<AnyRec | null>(null);

  const sorted = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = !s
      ? plantas
      : plantas.filter((x) => {
          const nombre = String(x.nombre ?? "").toLowerCase();
          const razon = String(x.razonSocial ?? "").toLowerCase();
          const reg = String(x.nroRegistro ?? "").toLowerCase();
          const ubg = String(x.ubigeoTexto ?? "").toLowerCase();
          return nombre.includes(s) || razon.includes(s) || reg.includes(s) || ubg.includes(s);
        });

    return [...list].sort((a, b) =>
      String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es")
    );
  }, [plantas, q]);

  return (
    <div className="mt-2">
      <ListBox
        placeholder="Buscar planta (nombre / razón / registro / ubigeo)…"
        value={q}
        onChange={setQ}
        countText={`${sorted.length}/${plantas.length}`}
      />

      <ScrollList>
        {sorted.length === 0 ? (
          <div className="p-3 text-sm text-slate-500">Sin resultados</div>
        ) : (
          <ul className="divide-y">
            {sorted.map((p) => (
              <li key={p.id}>
                <button
                  className="w-full text-left p-3 hover:bg-slate-50"
                  onClick={() => {
                    setSelected(p);
                    setOpen(true);
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.nombre || "(sin nombre)"}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {p.razonSocial || "-"} • {p.nroRegistro || "-"}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 whitespace-nowrap">
                      {p.activa ? "Activa" : "Inactiva"}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ScrollList>

      <Modal
        open={open}
        title={selected?.nombre ? `Planta: ${selected.nombre}` : "Planta"}
        onClose={() => {
          setOpen(false);
          setSelected(null);
        }}
      >
        {selected ? (
          <PlantaEditorCard
            p={selected}
            onSaved={async () => {
              setOpen(false);
              setSelected(null);
              await onSaved();
            }}
            onDeleted={async () => {
              setOpen(false);
              setSelected(null);
              await onDeleted();
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}

/* ------------------- STATIONS ------------------- */
function StationListWithModal({
  stations,
  onSaved,
  onDeleted,
}: {
  stations: AnyRec[];
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<AnyRec | null>(null);

  const sorted = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = !s
      ? stations
      : stations.filter((x) => {
          const nombre = String(x.nombre ?? "").toLowerCase();
          const razon = String(x.razonSocial ?? "").toLowerCase();
          const reg = String(x.nroRegistro ?? "").toLowerCase();
          const ubg = String(x.ubigeoTexto ?? "").toLowerCase();
          return nombre.includes(s) || razon.includes(s) || reg.includes(s) || ubg.includes(s);
        });

    return [...list].sort((a, b) =>
      String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es")
    );
  }, [stations, q]);

  return (
    <div className="mt-2">
      <ListBox
        placeholder="Buscar estación (nombre / razón / registro / ubigeo)…"
        value={q}
        onChange={setQ}
        countText={`${sorted.length}/${stations.length}`}
      />

      <ScrollList>
        {sorted.length === 0 ? (
          <div className="p-3 text-sm text-slate-500">Sin resultados</div>
        ) : (
          <ul className="divide-y">
            {sorted.map((st) => (
              <li key={st.id}>
                <button
                  className="w-full text-left p-3 hover:bg-slate-50"
                  onClick={() => {
                    setSelected(st);
                    setOpen(true);
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{st.nombre || "(sin nombre)"}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {st.razonSocial || "-"} • {st.nroRegistro || "-"}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 whitespace-nowrap">
                      {st.activa ? "Activa" : "Inactiva"}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ScrollList>

      <Modal
        open={open}
        title={selected?.nombre ? `Estación: ${selected.nombre}` : "Estación"}
        onClose={() => {
          setOpen(false);
          setSelected(null);
        }}
      >
        {selected ? (
          <StationEditorCard
            s={selected}
            onSaved={async () => {
              setOpen(false);
              setSelected(null);
              await onSaved();
            }}
            onDeleted={async () => {
              setOpen(false);
              setSelected(null);
              await onDeleted();
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}

/* ------------------- DRIVERS ------------------- */
function DriverListWithModal({
  drivers,
  onSaved,
  onDeleted,
}: {
  drivers: AnyRec[];
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<AnyRec | null>(null);

  const sorted = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = !s
      ? drivers
      : drivers.filter((x) => {
          const nombre = String(x.nombreCompleto ?? "").toLowerCase();
          const sede = String(x.sede ?? "").toLowerCase();
          const tipo = String(x.tipoUnidad ?? "").toLowerCase();
          return nombre.includes(s) || sede.includes(s) || tipo.includes(s);
        });

    return [...list].sort((a, b) =>
      String(a.nombreCompleto ?? "").localeCompare(String(b.nombreCompleto ?? ""), "es")
    );
  }, [drivers, q]);

  return (
    <div className="mt-2">
      <ListBox
        placeholder="Buscar conductor (nombre / sede / tipo)…"
        value={q}
        onChange={setQ}
        countText={`${sorted.length}/${drivers.length}`}
      />

      <ScrollList>
        {sorted.length === 0 ? (
          <div className="p-3 text-sm text-slate-500">Sin resultados</div>
        ) : (
          <ul className="divide-y">
            {sorted.map((d) => (
              <li key={d.id}>
                <button
                  className="w-full text-left p-3 hover:bg-slate-50"
                  onClick={() => {
                    setSelected(d);
                    setOpen(true);
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{d.nombreCompleto || "(sin nombre)"}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {d.tipoUnidad || "-"} • {d.sede || "-"}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 whitespace-nowrap">
                      {d.activo ? "Activo" : "Inactivo"}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ScrollList>

      <Modal
        open={open}
        title={selected?.nombreCompleto ? `Conductor: ${selected.nombreCompleto}` : "Conductor"}
        onClose={() => {
          setOpen(false);
          setSelected(null);
        }}
      >
        {selected ? (
          <DriverEditorCard
            d={selected}
            onSaved={async () => {
              setOpen(false);
              setSelected(null);
              await onSaved();
            }}
            onDeleted={async () => {
              setOpen(false);
              setSelected(null);
              await onDeleted();
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}

/* ------------------- TRUCKS ------------------- */
function TruckListWithModal({
  trucks,
  drivers,
  onSaved,
  onDeleted,
}: {
  trucks: AnyRec[];
  drivers: AnyRec[];
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<AnyRec | null>(null);

  const sorted = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = !s
      ? trucks
      : trucks.filter((x) => {
          const alias = String(x.alias ?? "").toLowerCase();
          const pat = String(x.patente ?? "").toLowerCase();
          const gps = String(x.gpsProviderId ?? "").toLowerCase();
          const sede = String(x.sede ?? "").toLowerCase();
          const tipo = String(x.tipoUnidad ?? "").toLowerCase();
          return alias.includes(s) || pat.includes(s) || gps.includes(s) || sede.includes(s) || tipo.includes(s);
        });

    return [...list].sort((a, b) =>
      String(a.alias ?? "").localeCompare(String(b.alias ?? ""), "es")
    );
  }, [trucks, q]);

  return (
    <div className="mt-2">
      <ListBox
        placeholder="Buscar cisterna (alias / patente / gps / sede / tipo)…"
        value={q}
        onChange={setQ}
        countText={`${sorted.length}/${trucks.length}`}
      />

      <ScrollList>
        {sorted.length === 0 ? (
          <div className="p-3 text-sm text-slate-500">Sin resultados</div>
        ) : (
          <ul className="divide-y">
            {sorted.map((t) => (
              <li key={t.id}>
                <button
                  className="w-full text-left p-3 hover:bg-slate-50"
                  onClick={() => {
                    setSelected(t);
                    setOpen(true);
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{t.alias || "(sin alias)"}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {t.patente || "-"} • GPS: {t.gpsProviderId || "-"}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 whitespace-nowrap">
                      {t.sede || "-"} • {t.tipoUnidad || "-"}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ScrollList>

      <Modal
        open={open}
        title={selected?.alias ? `Cisterna: ${selected.alias}` : "Cisterna"}
        onClose={() => {
          setOpen(false);
          setSelected(null);
        }}
      >
        {selected ? (
          <TruckEditorCard
            t={selected}
            drivers={drivers}
            onSaved={async () => {
              setOpen(false);
              setSelected(null);
              await onSaved();
            }}
            onDeleted={async () => {
              setOpen(false);
              setSelected(null);
              await onDeleted();
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}

/** =========================
 *  PLANTAS editor
 * ========================= */
function PlantaEditorCard({
  p,
  onSaved,
  onDeleted,
}: {
  p: AnyRec;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [nombre, setNombre] = useState(String(p.nombre ?? ""));
  const [razonSocial, setRazonSocial] = useState(String(p.razonSocial ?? ""));
  const [actividadCodigo, setActividadCodigo] = useState(String(p.actividadCodigo ?? ""));
  const [actividadNombre, setActividadNombre] = useState(String(p.actividadNombre ?? ""));
  const [nroRegistro, setNroRegistro] = useState(String(p.nroRegistro ?? ""));
  const [fechaEmision, setFechaEmision] = useState(String(p.fechaEmision ?? ""));
  const [ubigeoTexto, setUbigeoTexto] = useState(String(p.ubigeoTexto ?? ""));

  const [direccion, setDireccion] = useState(String(p.direccion ?? ""));
  const [lat, setLat] = useState(String(p.geoFence?.center?.lat ?? ""));
  const [lng, setLng] = useState(String(p.geoFence?.center?.lng ?? ""));
  const [rad, setRad] = useState(String(p.geoFence?.radiusM ?? ""));
  const [activa, setActiva] = useState(Boolean(p.activa ?? true));

  const save = async () => {
    setSaving(true);
    try {
      const centerLat = lat ? Number(lat) : null;
      const centerLng = lng ? Number(lng) : null;
      const radiusM = rad ? Number(rad) : null;

      await updateCisterna(p.id, {
        nombre,
        razonSocial: razonSocial || null,
        actividadCodigo: actividadCodigo || null,
        actividadNombre: actividadNombre || null,
        nroRegistro: nroRegistro || null,
        fechaEmision: fechaEmision || null,
        ubigeoTexto: ubigeoTexto || null,

        direccion: direccion || null,
        geoFence:
          centerLat != null && centerLng != null && radiusM != null
            ? { type: "circle", center: { lat: centerLat, lng: centerLng }, radiusM }
            : null,
        activa,
      });

      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!confirm(`¿Eliminar planta "${p.nombre}"?`)) return;
    setDeleting(true);
    try {
      await deleteCisterna(p.id);
      onDeleted();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="border p-3 rounded">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-medium">{p.nombre}</div>
          <div className="text-xs text-slate-500">id: {p.id}</div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={save} disabled={saving}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
          <Button variant="danger" onClick={del} disabled={deleting}>
            {deleting ? "Eliminando…" : "Eliminar"}
          </Button>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="text-sm">Nombre</label>
          <Input value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>

        <div className="md:col-span-2">
          <label className="text-sm">Razón Social</label>
          <Input value={razonSocial} onChange={(e) => setRazonSocial(e.target.value)} />
        </div>

        <Input placeholder="Actividad Código" value={actividadCodigo} onChange={(e) => setActividadCodigo(e.target.value)} />
        <Input placeholder="Actividad Nombre" value={actividadNombre} onChange={(e) => setActividadNombre(e.target.value)} />

        <Input placeholder="Nro Registro" value={nroRegistro} onChange={(e) => setNroRegistro(e.target.value)} />
        <Input type="date" value={fechaEmision} onChange={(e) => setFechaEmision(e.target.value)} />

        <div className="md:col-span-2">
          <label className="text-sm">Ubigeo</label>
          <Input value={ubigeoTexto} onChange={(e) => setUbigeoTexto(e.target.value)} />
        </div>

        <div className="md:col-span-2">
          <label className="text-sm">Dirección</label>
          <Input value={direccion} onChange={(e) => setDireccion(e.target.value)} />
        </div>

        <Input placeholder="Lat" value={lat} onChange={(e) => setLat(e.target.value)} />
        <Input placeholder="Lng" value={lng} onChange={(e) => setLng(e.target.value)} />

        <div className="md:col-span-2">
          <Input placeholder="Radio (m)" value={rad} onChange={(e) => setRad(e.target.value)} />
        </div>

        <div className="md:col-span-2 flex items-center gap-2">
          <input type="checkbox" checked={activa} onChange={(e) => setActiva(e.target.checked)} />
          <span className="text-sm">Activa</span>
        </div>
      </div>
    </div>
  );
}

/** =========================
 *  STATIONS editor
 * ========================= */
function StationEditorCard({
  s,
  onSaved,
  onDeleted,
}: {
  s: AnyRec;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [nombre, setNombre] = useState(String(s.nombre ?? ""));
  const [razonSocial, setRazonSocial] = useState(String(s.razonSocial ?? ""));
  const [actividadCodigo, setActividadCodigo] = useState(String(s.actividadCodigo ?? ""));
  const [actividadNombre, setActividadNombre] = useState(String(s.actividadNombre ?? ""));
  const [nroRegistro, setNroRegistro] = useState(String(s.nroRegistro ?? ""));
  const [fechaEmision, setFechaEmision] = useState(String(s.fechaEmision ?? ""));
  const [ubigeoTexto, setUbigeoTexto] = useState(String(s.ubigeoTexto ?? ""));

  const [direccion, setDireccion] = useState(String(s.direccion ?? ""));
  const [lat, setLat] = useState(String(s.geoFence?.center?.lat ?? ""));
  const [lng, setLng] = useState(String(s.geoFence?.center?.lng ?? ""));
  const [rad, setRad] = useState(String(s.geoFence?.radiusM ?? ""));
  const [activa, setActiva] = useState(Boolean(s.activa ?? true));

  const save = async () => {
    setSaving(true);
    try {
      const centerLat = lat ? Number(lat) : null;
      const centerLng = lng ? Number(lng) : null;
      const radiusM = rad ? Number(rad) : null;

      await updateStation(s.id, {
        nombre,
        razonSocial: razonSocial || null,
        actividadCodigo: actividadCodigo || null,
        actividadNombre: actividadNombre || null,
        nroRegistro: nroRegistro || null,
        fechaEmision: fechaEmision || null,
        ubigeoTexto: ubigeoTexto || null,

        direccion: direccion || null,
        geoFence:
          centerLat != null && centerLng != null && radiusM != null
            ? { type: "circle", center: { lat: centerLat, lng: centerLng }, radiusM }
            : null,
        activa,
      });

      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!confirm(`¿Eliminar estación "${s.nombre}"?`)) return;
    setDeleting(true);
    try {
      await deleteStation(s.id);
      onDeleted();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="border p-3 rounded">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-medium">{s.nombre}</div>
          <div className="text-xs text-slate-500">id: {s.id}</div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={save} disabled={saving}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
          <Button variant="danger" onClick={del} disabled={deleting}>
            {deleting ? "Eliminando…" : "Eliminar"}
          </Button>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="text-sm">Nombre</label>
          <Input value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>

        <div className="md:col-span-2">
          <label className="text-sm">Razón Social</label>
          <Input value={razonSocial} onChange={(e) => setRazonSocial(e.target.value)} />
        </div>

        <Input placeholder="Actividad Código" value={actividadCodigo} onChange={(e) => setActividadCodigo(e.target.value)} />
        <Input placeholder="Actividad Nombre" value={actividadNombre} onChange={(e) => setActividadNombre(e.target.value)} />

        <Input placeholder="Nro Registro" value={nroRegistro} onChange={(e) => setNroRegistro(e.target.value)} />
        <Input type="date" value={fechaEmision} onChange={(e) => setFechaEmision(e.target.value)} />

        <div className="md:col-span-2">
          <label className="text-sm">Ubigeo</label>
          <Input value={ubigeoTexto} onChange={(e) => setUbigeoTexto(e.target.value)} />
        </div>

        <div className="md:col-span-2">
          <label className="text-sm">Dirección</label>
          <Input value={direccion} onChange={(e) => setDireccion(e.target.value)} />
        </div>

        <Input placeholder="Lat" value={lat} onChange={(e) => setLat(e.target.value)} />
        <Input placeholder="Lng" value={lng} onChange={(e) => setLng(e.target.value)} />

        <div className="md:col-span-2">
          <Input placeholder="Radio (m)" value={rad} onChange={(e) => setRad(e.target.value)} />
        </div>

        <div className="md:col-span-2 flex items-center gap-2">
          <input type="checkbox" checked={activa} onChange={(e) => setActiva(e.target.checked)} />
          <span className="text-sm">Activa</span>
        </div>
      </div>
    </div>
  );
}

/** =========================
 *  DRIVERS editor
 * ========================= */
function DriverEditorCard({
  d,
  onSaved,
  onDeleted,
}: {
  d: AnyRec;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [nombreCompleto, setNombreCompleto] = useState(String(d.nombreCompleto ?? ""));
  const [tipoUnidad, setTipoUnidad] = useState<"CISTERNA" | "LECHERA">((d.tipoUnidad ?? "CISTERNA") as any);
  const [sede, setSede] = useState(String(d.sede ?? "PIURA"));
  const [dni, setDni] = useState(String(d.dni ?? ""));
  const [telefono, setTelefono] = useState(String(d.telefono ?? ""));
  const [licencia, setLicencia] = useState(String(d.licencia ?? ""));
  const [activo, setActivo] = useState(Boolean(d.activo ?? true));

  const save = async () => {
    setSaving(true);
    try {
      await updateDriver(d.id, {
        nombreCompleto,
        tipoUnidad,
        sede,
        dni: dni || null,
        telefono: telefono || null,
        licencia: licencia || null,
        activo,
      });
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!confirm(`¿Eliminar conductor "${d.nombreCompleto}"?`)) return;
    setDeleting(true);
    try {
      await deleteDriver(d.id);
      onDeleted();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="border p-3 rounded">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-medium">{d.nombreCompleto}</div>
          <div className="text-xs text-slate-500">id: {d.id}</div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={save} disabled={saving}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
          <Button variant="danger" onClick={del} disabled={deleting}>
            {deleting ? "Eliminando…" : "Eliminar"}
          </Button>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-4">
        <div className="md:col-span-2">
          <Input placeholder="Nombre completo" value={nombreCompleto} onChange={(e) => setNombreCompleto(e.target.value)} />
        </div>

        <Select value={tipoUnidad} onChange={(e) => setTipoUnidad(e.target.value as any)}>
          <option value="CISTERNA">CONDUCTOR CISTERNA</option>
          <option value="LECHERA">CONDUCTOR LECHERA</option>
        </Select>

        <Input placeholder="Sede" value={sede} onChange={(e) => setSede(e.target.value)} />

        <Input placeholder="DNI" value={dni} onChange={(e) => setDni(e.target.value)} />
        <Input placeholder="Teléfono" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
        <Input placeholder="Licencia" value={licencia} onChange={(e) => setLicencia(e.target.value)} />

        <div className="md:col-span-4 flex items-center gap-2">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
          <span className="text-sm">Activo</span>
        </div>
      </div>
    </div>
  );
}

/** =========================
 *  TRUCK editor (sin presintos)
 * ========================= */
function TruckEditorCard({
  t,
  drivers,
  onSaved,
  onDeleted,
}: {
  t: AnyRec;
  drivers: AnyRec[];
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [alias, setAlias] = useState(String(t.alias ?? ""));
  const [pat, setPat] = useState(String(t.patente ?? ""));
  const [gpsId, setGpsId] = useState(String(t.gpsProviderId ?? ""));

  const [driverId, setDriverId] = useState(String(t.driverId ?? ""));
  const [n, setN] = useState(String(t.compartimientosCount ?? ""));
  const [cap, setCap] = useState(String(t.compartimientoCapacidadGal ?? ""));

  const nCompart = useMemo(() => {
    const x = Number(n || 0);
    return Number.isFinite(x) && x > 0 ? Math.floor(x) : 0;
  }, [n]);

  const save = async () => {
    setSaving(true);
    try {
      const capNum = cap ? Number(cap) : null;
      const drv = drivers.find((d) => d.id === driverId) ?? null;

      await updateTruck(t.id, {
        alias,
        patente: pat || null,
        gpsProviderId: gpsId || null,

        compartimientosCount: nCompart || null,
        compartimientoCapacidadGal: Number.isFinite(capNum as any) ? capNum : null,

        driverId: driverId || null,
        tipoUnidad: drv?.tipoUnidad ?? null,
        sede: drv?.sede ?? null,

        // ✅ nunca presintos acá
        presintos: null,
      });

      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!confirm(`¿Eliminar cisterna "${t.alias}"?`)) return;
    setDeleting(true);
    try {
      await deleteTruck(t.id);
      onDeleted();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="border p-3 rounded">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-medium">{t.alias}</div>
          <div className="text-slate-600">{t.patente || "-"}</div>
          <div className="text-xs text-slate-500">id: {t.id}</div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={save} disabled={saving}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
          <Button variant="danger" onClick={del} disabled={deleting}>
            {deleting ? "Eliminando…" : "Eliminar"}
          </Button>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-4">
        <Input placeholder="Alias" value={alias} onChange={(e) => setAlias(e.target.value)} />
        <Input placeholder="Patente" value={pat} onChange={(e) => setPat(e.target.value)} />
        <Input placeholder="GPS ID" value={gpsId} onChange={(e) => setGpsId(e.target.value)} />

        <Select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
          <option value="">(sin conductor)</option>
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombreCompleto} — {d.tipoUnidad} — {d.sede}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <Input placeholder="Compartimientos (N)" type="number" value={n} onChange={(e) => setN(e.target.value)} />
        <Input placeholder="Capacidad x compart. (gal)" type="number" value={cap} onChange={(e) => setCap(e.target.value)} />
        <div />
      </div>
    </div>
  );
}
