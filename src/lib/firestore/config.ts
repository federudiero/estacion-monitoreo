import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";

/** =========================
 * Helpers
 * ========================= */
export type Ubigeo = {
  dep?: string | null;
  prov?: string | null;
  dist?: string | null;
  codigo?: string | null;
};

function buildUbigeoFromText(txt?: string | null): Ubigeo | null {
  const t = String(txt ?? "").trim();
  if (!t) return null;

  // Esperado: "PIURA / TALARA / PARIÑAS"
  const parts = t.split("/").map((x) => x.trim()).filter(Boolean);
  return {
    dep: parts[0] ?? null,
    prov: parts[1] ?? null,
    dist: parts[2] ?? null,
  };
}

/** =========================
 * USERS
 * ========================= */
export async function upsertUser(
  uid: string,
  data: {
    role: "admin" | "estacion";
    stationId?: string | null;
    name?: string | null;
    email?: string | null;
  }
) {
  await setDoc(
    doc(db, "users", uid),
    {
      ...data,
      stationId: data.stationId ?? null,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/** =========================
 * STATIONS (grifo)
 * ========================= */
export async function createStation(input: {
  nombre: string;

  // padrón
  razonSocial?: string | null;
  actividadCodigo?: string | null; // "050", "056", etc
  actividadNombre?: string | null; // label completo
  nroRegistro?: string | null;
  fechaEmision?: string | null; // "YYYY-MM-DD"
  ubigeoTexto?: string | null; // "PIURA / TALARA / PARIÑAS"
  ubigeoCodigo?: string | null; // opcional (si lo tenés)

  // dirección / geofence
  direccion?: string | null;
  centerLat?: number;
  centerLng?: number;
  radiusM?: number;

  activa?: boolean;
}) {
  const ubigeo = buildUbigeoFromText(input.ubigeoTexto ?? null);

  const ref = await addDoc(collection(db, "stations"), {
    nombre: input.nombre,

    razonSocial: input.razonSocial ?? null,
    actividadCodigo: input.actividadCodigo ?? null,
    actividadNombre: input.actividadNombre ?? null,
    nroRegistro: input.nroRegistro ?? null,
    fechaEmision: input.fechaEmision ?? null,
    ubigeoTexto: input.ubigeoTexto ?? null,
    ubigeo: ubigeo ? { ...ubigeo, codigo: input.ubigeoCodigo ?? null } : null,

    direccion: input.direccion ?? null,
    geoFence:
      input.centerLat != null && input.centerLng != null && input.radiusM != null
        ? {
            type: "circle",
            center: { lat: input.centerLat, lng: input.centerLng },
            radiusM: input.radiusM,
          }
        : null,

    activa: input.activa ?? true,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return ref.id;
}

export async function listStations() {
  const q = query(collection(db, "stations"), orderBy("nombre", "asc"), limit(300));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export async function updateStation(stationId: string, patch: Record<string, any>) {
  // si te pasan ubigeoTexto, autogeneramos ubigeo estructurado
  const next: Record<string, any> = { ...patch };

  if ("ubigeoTexto" in next) {
    const ub = buildUbigeoFromText(next.ubigeoTexto ?? null);
    next.ubigeo = ub ? { ...ub, codigo: next.ubigeoCodigo ?? null } : null;
  }

  await updateDoc(doc(db, "stations", stationId), {
    ...next,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteStation(stationId: string) {
  await deleteDoc(doc(db, "stations", stationId));
}

/** =========================
 * TRUCKS (cisternas/unidades)
 * ========================= */
export async function createTruck(input: {
  alias: string;
  patente?: string | null;
  gpsProviderId?: string | null;

  // capacidad cisterna
  compartimientosCount?: number | null;
  compartimientoCapacidadGal?: number | null;

  // asignación
  driverId?: string | null;
  tipoUnidad?: "CISTERNA" | "LECHERA" | null;
  sede?: string | null;

  // NO usar presintos acá (se cargan en la ORDEN)
}) {
  const ref = await addDoc(collection(db, "trucks"), {
    alias: input.alias,
    patente: input.patente ?? null,
    gpsProviderId: input.gpsProviderId ?? null,

    compartimientosCount: input.compartimientosCount ?? null,
    compartimientoCapacidadGal: input.compartimientoCapacidadGal ?? null,
    presintos: null,

    driverId: input.driverId ?? null,
    tipoUnidad: input.tipoUnidad ?? null,
    sede: input.sede ?? null,

    status: "idle",
    lastPosition: null,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateTruck(truckId: string, patch: Record<string, any>) {
  await updateDoc(doc(db, "trucks", truckId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function listTrucks() {
  const q = query(collection(db, "trucks"), orderBy("alias", "asc"), limit(400));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export async function deleteTruck(truckId: string) {
  await deleteDoc(doc(db, "trucks", truckId));
}

/** =========================
 * PLANTAS (collection cisternas) = ORIGEN
 * ========================= */
export async function createCisterna(input: {
  nombre: string;

  // padrón
  razonSocial?: string | null;
  actividadCodigo?: string | null; // "040"
  actividadNombre?: string | null;
  nroRegistro?: string | null;
  fechaEmision?: string | null; // "YYYY-MM-DD"
  ubigeoTexto?: string | null;
  ubigeoCodigo?: string | null;

  // dirección / geofence
  direccion?: string | null;
  centerLat?: number;
  centerLng?: number;
  radiusM?: number;

  activa?: boolean;
}) {
  const ubigeo = buildUbigeoFromText(input.ubigeoTexto ?? null);

  const ref = await addDoc(collection(db, "cisternas"), {
    nombre: input.nombre,

    razonSocial: input.razonSocial ?? null,
    actividadCodigo: input.actividadCodigo ?? null,
    actividadNombre: input.actividadNombre ?? null,
    nroRegistro: input.nroRegistro ?? null,
    fechaEmision: input.fechaEmision ?? null,
    ubigeoTexto: input.ubigeoTexto ?? null,
    ubigeo: ubigeo ? { ...ubigeo, codigo: input.ubigeoCodigo ?? null } : null,

    direccion: input.direccion ?? null,
    geoFence:
      input.centerLat != null && input.centerLng != null && input.radiusM != null
        ? {
            type: "circle",
            center: { lat: input.centerLat, lng: input.centerLng },
            radiusM: input.radiusM,
          }
        : null,

    activa: input.activa ?? true,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return ref.id;
}

export async function listCisternas() {
  const q = query(collection(db, "cisternas"), orderBy("nombre", "asc"), limit(400));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export async function updateCisterna(cisternaId: string, patch: Record<string, any>) {
  const next: Record<string, any> = { ...patch };

  if ("ubigeoTexto" in next) {
    const ub = buildUbigeoFromText(next.ubigeoTexto ?? null);
    next.ubigeo = ub ? { ...ub, codigo: next.ubigeoCodigo ?? null } : null;
  }

  await updateDoc(doc(db, "cisternas", cisternaId), {
    ...next,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCisterna(cisternaId: string) {
  await deleteDoc(doc(db, "cisternas", cisternaId));
}

/** =========================
 * DRIVERS (conductores)
 * ========================= */
export async function createDriver(input: {
  nombreCompleto: string;
  tipoUnidad: "CISTERNA" | "LECHERA";
  sede: string; // PIURA/TALARA/LIMA/TRUJILLO...
  dni?: string | null;
  telefono?: string | null;
  licencia?: string | null;
  activo?: boolean;
}) {
  const ref = await addDoc(collection(db, "drivers"), {
    nombreCompleto: input.nombreCompleto,
    tipoUnidad: input.tipoUnidad,
    sede: input.sede,

    dni: input.dni ?? null,
    telefono: input.telefono ?? null,
    licencia: input.licencia ?? null,

    activo: input.activo ?? true,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function listDrivers() {
  const q = query(collection(db, "drivers"), orderBy("nombreCompleto", "asc"), limit(600));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export async function updateDriver(driverId: string, patch: Record<string, any>) {
  await updateDoc(doc(db, "drivers", driverId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteDriver(driverId: string) {
  await deleteDoc(doc(db, "drivers", driverId));
}
