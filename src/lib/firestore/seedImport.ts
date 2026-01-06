import {
  collection,
  doc,
  setDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { seedConfig } from "../../seed/seedConfig";
import type { SeedItem } from "../../seed/seedConfig"; // 👈 type import

const COL = {
  cisternas: "cisternas",
  stations: "stations",
  drivers: "drivers",
  trucks: "trucks",
};

type Registro = Extract<SeedItem, { tipo: "registro_hidrocarburos" }>;
type Conductor = Extract<SeedItem, { tipo: "conductor" }>;

const isRegistro = (x: SeedItem): x is Registro => x.tipo === "registro_hidrocarburos";
const isConductor = (x: SeedItem): x is Conductor => x.tipo === "conductor";

function parseActCode(actividad: string): string | null {
  const m = String(actividad || "").trim().match(/^(\d{3})/);
  return m?.[1] ?? null;
}

function dmyToYmd(fecha?: string): string | null {
  if (!fecha) return null;
  const s = String(fecha).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  return `${yyyy}-${mm}-${dd}`;
}

function normId(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[^\w]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 150)
    .toLowerCase();
}

function inferTipoUnidad(txt: string): "CISTERNA" | "LECHERA" {
  const up = String(txt || "").toUpperCase();
  return up.includes("LECHERA") ? "LECHERA" : "CISTERNA";
}

async function upsertById(colName: string, id: string, data: Record<string, any>) {
  const ref = doc(db, colName, id);
  await setDoc(
    ref,
    {
      ...data,
      updatedAt: serverTimestamp(),
      // ⚠️ Si querés evitar pisar createdAt, lo sacamos o lo manejamos distinto
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}

async function upsertByNroRegistro(colName: string, nroRegistro: string, data: Record<string, any>) {
  const id = normId(`reg_${nroRegistro}`);
  await upsertById(colName, id, data);
  return id;
}

export async function importSeedConfigToFirestore() {
  // ✅ fuerza tipado aunque TS te lo traiga como any
  const items: SeedItem[] = (seedConfig.items ?? []) as SeedItem[];

  const regs = items.filter(isRegistro);
  const drivers = items.filter(isConductor);

  // ====== 1) Plantas (040) => cisternas; resto => stations
  for (const r of regs) {
    const actCod = parseActCode(r.actividad);
    const isPlanta = actCod === "040";

    const payload = {
      nombre: (r.razonSocial || r.direccion || `REG ${r.nroRegistro}`).slice(0, 120),
      razonSocial: r.razonSocial || null,
      actividadCodigo: actCod || null,
      actividadNombre: r.actividad || null,
      nroRegistro: r.nroRegistro || null,
      fechaEmision: dmyToYmd(r.fechaEmision) || null,
      ubigeoTexto: r.ubigeo || null,
      direccion: r.direccion || null,

      geoFence: null,
      activa: true,
    };

    if (isPlanta) {
      await upsertByNroRegistro(COL.cisternas, r.nroRegistro, payload);
    } else {
      await upsertByNroRegistro(COL.stations, r.nroRegistro, payload);
    }
  }

  // ====== 2) Drivers
  for (const d of drivers) {
    const nombre = String(d.conductor || "").trim();
    const sede = String(d.sede || "PIURA").trim();
    const tipoUnidad = inferTipoUnidad(d.conductorUnidad);

    const id = normId(`drv_${nombre}_${tipoUnidad}_${sede}`);
    await upsertById(COL.drivers, id, {
      nombreCompleto: nombre,
      tipoUnidad,
      sede,
      dni: null,
      telefono: null,
      licencia: null,
      activo: true,
    });
  }

  return { ok: true, total: items.length };
}

/**
 * ✅ GPS: Update lastPosition por gpsProviderId (cuando te llegue lat/lng)
 */
export async function updateTruckLastPositionByGpsId(args: {
  gpsProviderId: string;
  lat: number;
  lng: number;
  tsISO?: string;
  speedKmh?: number;
  heading?: number;
}) {
  const { gpsProviderId, lat, lng, tsISO, speedKmh, heading } = args;

  const q = query(collection(db, COL.trucks), where("gpsProviderId", "==", gpsProviderId));
  const snap = await getDocs(q);
  if (snap.empty) throw new Error(`No existe truck con gpsProviderId=${gpsProviderId}`);

  const truckDoc = snap.docs[0];
  await setDoc(
    truckDoc.ref,
    {
      lastPosition: {
        lat,
        lng,
        ts: tsISO || new Date().toISOString(),
        ...(typeof speedKmh === "number" ? { speedKmh } : {}),
        ...(typeof heading === "number" ? { heading } : {}),
      },
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
