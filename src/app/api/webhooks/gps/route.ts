import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const BodySchema = z.object({
  truckId: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  ts: z.string().min(1), // ISO
});

function getAdminDb() {
  if (!getApps().length) {
    // Optional: If you want Admin SDK, provide service account in environment.
    // For a quick start, you can deploy webhook as Cloud Function with default creds.
    // Here we initialize with application default credentials (works on GCP).
    initializeApp();
  }
  return getFirestore();
}

type CircleFence = { type: "circle"; center: { lat: number; lng: number }; radiusM: number };

function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const q = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * R * Math.asin(Math.sqrt(q));
}

function insideCircle(pos: { lat: number; lng: number }, fence: CircleFence) {
  return haversineMeters(pos, fence.center) <= fence.radiusM;
}

export async function POST(req: NextRequest) {
  const secret = process.env.GPS_WEBHOOK_SECRET;
  if (secret) {
    const got = req.headers.get("x-webhook-secret");
    if (got !== secret) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const json = await req.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.flatten() }, { status: 400 });
  }

  const { truckId, lat, lng, ts } = parsed.data;
  const db = getAdminDb();

  // Update truck lastPosition
  await db.collection("trucks").doc(truckId).set({
    lastPosition: { lat, lng, ts },
    updatedAt: new Date(),
  }, { merge: true });

  // Find active orders for this truck (pendiente/en_viaje/llegado but not cerrado)
  const activeSnap = await db.collection("orders")
    .where("truckId", "==", truckId)
    .where("status", "in", ["pendiente", "en_viaje", "llegado"])
    .limit(5)
    .get();

  const pos = { lat, lng };
  for (const docSnap of activeSnap.docs) {
    const orderId = docSnap.id;
    const order = docSnap.data() as any;

    // Load station fence
    const st = await db.collection("stations").doc(order.stationId).get();
    const station = st.exists ? (st.data() as any) : null;
    const fence: CircleFence | null = station?.geoFence?.type === "circle" ? station.geoFence : null;

    // Events collection
    const eventsCol = db.collection("orders").doc(orderId).collection("events");
    await eventsCol.add({ ts: new Date(ts), type: "GPS_POS", by: "system", meta: { lat, lng } });

    // Minimal state machine:
    // - If order is pendiente and truck moved -> mark en_viaje (first GPS point)
    if (order.status === "pendiente") {
      await db.collection("orders").doc(orderId).set({
        status: "en_viaje",
        departureAt: new Date(ts),
        updatedAt: new Date(),
      }, { merge: true });
      await eventsCol.add({ ts: new Date(ts), type: "GPS_EXIT", by: "system", meta: { reason: "first_position" } });
    }

    // - If inside station geofence -> mark llegado
    if (fence && insideCircle(pos, fence) && order.status !== "cerrado" && order.status !== "llegado") {
      await db.collection("orders").doc(orderId).set({
        status: "llegado",
        arrivalAt: new Date(ts),
        updatedAt: new Date(),
      }, { merge: true });
      await eventsCol.add({ ts: new Date(ts), type: "GPS_ARRIVE", by: "system", meta: { stationId: order.stationId } });
    }
  }

  return NextResponse.json({ ok: true });
}
