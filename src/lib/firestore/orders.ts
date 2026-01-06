// src/lib/firestore/orders.ts
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { OrderEventType } from "@/lib/types";

/**
 * Presintos guardados EN LA ORDEN:
 * - 1 presinto por compartimiento
 * - + 1 presinto adicional
 */
export type OrderPresintos = {
  compartimientos: Array<string | null>; // largo N
  extra: string | null; // 1 adicional
};

type CreateOrderInput = {
  createdByUid: string;
  cisternaId: string; // planta (origen) -> collection cisternas
  truckId: string; // cisterna/unidad -> collection trucks
  stationId: string; // grifo -> collection stations
  product: string;
  litrosPlanificados: number;
  eta?: string | null;
  presintos?: OrderPresintos | null;
};

type UpdateOrderPatch = {
  cisternaId?: string;
  truckId?: string;
  stationId?: string;
  product?: string;
  litrosPlanificados?: number;
  eta?: string | null;
  presintos?: OrderPresintos | null;
};

function safeEventType(type: string): OrderEventType {
  // Fallback para no romper si tu union/enum no incluye el string nuevo
  return type as unknown as OrderEventType;
}

export async function createOrder(input: CreateOrderInput) {
  const ref = await addDoc(collection(db, "orders"), {
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),

    createdByUid: input.createdByUid,

    cisternaId: input.cisternaId,
    truckId: input.truckId,
    stationId: input.stationId,

    product: input.product,
    litrosPlanificados: input.litrosPlanificados,
    eta: input.eta ?? null,

    presintos: input.presintos ?? null,

    status: "pendiente",
    auditLocked: false,
  });

  await addOrderEvent(ref.id, safeEventType("CREATED"), input.createdByUid, {
    cisternaId: input.cisternaId,
    truckId: input.truckId,
    stationId: input.stationId,
    product: input.product,
    litrosPlanificados: input.litrosPlanificados,
    eta: input.eta ?? null,
    presintos: input.presintos ?? null,
  });

  return ref.id;
}

export async function addOrderEvent(
  orderId: string,
  type: OrderEventType,
  byUid: string,
  payload?: Record<string, any>
) {
  await addDoc(collection(db, "orders", orderId, "events"), {
    ts: serverTimestamp(),
    type,
    by: byUid,
    payload: payload ?? null,
  });
}

export async function listOrdersForAdmin() {
  const q = query(
    collection(db, "orders"),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export async function listOrdersForStation(stationId: string) {
  const q = query(
    collection(db, "orders"),
    where("stationId", "==", stationId),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export async function getOrder(orderId: string) {
  const snap = await getDoc(doc(db, "orders", orderId));
  return snap.exists() ? { id: snap.id, ...(snap.data() as any) } : null;
}

/** ✅ Edit admin (para corregir errores) */
export async function updateOrderAsAdmin(
  orderId: string,
  byUid: string,
  patch: UpdateOrderPatch
) {
  const ref = doc(db, "orders", orderId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Orden inexistente");

  const cur = snap.data() as any;
  if (cur.auditLocked) {
    throw new Error("Orden bloqueada (auditLocked). No se puede editar.");
  }

  await updateDoc(ref, {
    ...patch,
    updatedAt: serverTimestamp(),
  });

  await addOrderEvent(orderId, safeEventType("EDIT"), byUid, { patch });
}

/** ✅ Eliminar orden (admin) + borra events */
export async function deleteOrderAsAdmin(orderId: string, byUid: string) {
  // Registrar intención de borrado (si falla, igual se borra)
  try {
    // si tenés "DELETE_REQUEST" en tu OrderEventType, joya.
    // si no, safeEventType evita romper TS.
    await addOrderEvent(orderId, safeEventType("DELETE_REQUEST"), byUid, {
      action: "DELETE_REQUEST",
    });
  } catch {
    // fallback ultra seguro
    try {
      await addOrderEvent(orderId, safeEventType("EDIT"), byUid, {
        action: "DELETE_REQUEST",
      });
    } catch {}
  }

  // borrar subcolección events
  const evSnap = await getDocs(collection(db, "orders", orderId, "events"));
  for (const d of evSnap.docs) {
    await deleteDoc(doc(db, "orders", orderId, "events", d.id));
  }

  // borrar orden
  await deleteDoc(doc(db, "orders", orderId));
}

export async function closeOrderAsStation(
  orderId: string,
  payload: {
    litrosRecibidos: number;
    tanque?: string | null;
    medicionAntes?: number | null;
    medicionDespues?: number | null;
    observaciones?: string | null;
  }
) {
  const ref = doc(db, "orders", orderId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const cur = snap.data() as any;
  const diff =
    (payload.litrosRecibidos ?? 0) - (cur.litrosPlanificados ?? 0);

  await updateDoc(ref, {
    litrosRecibidos: payload.litrosRecibidos,
    diffLitros: diff,
    descarga: {
      tanque: payload.tanque ?? null,
      medicionAntes: payload.medicionAntes ?? null,
      medicionDespues: payload.medicionDespues ?? null,
      observaciones: payload.observaciones ?? null,
    },
    status: "cerrado",
    closedAt: serverTimestamp(),
    auditLocked: true,
    updatedAt: serverTimestamp(),
  });

  // evento de cierre (si no existe en tu union, fallback a EDIT)
  try {
    await addOrderEvent(orderId, safeEventType("CLOSED"), cur.createdByUid ?? "station", {
      litrosRecibidos: payload.litrosRecibidos,
      diffLitros: diff,
    });
  } catch {
    try {
      await addOrderEvent(orderId, safeEventType("EDIT"), cur.createdByUid ?? "station", {
        action: "CLOSED",
        litrosRecibidos: payload.litrosRecibidos,
        diffLitros: diff,
      });
    } catch {}
  }
}
