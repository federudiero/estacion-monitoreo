"use client";

import { Guard } from "@/lib/auth/guard";
import { Topbar } from "@/components/Topbar";
import { useUserRole } from "@/lib/auth/useUserRole";
import { Card } from "@/components/ui/Card";
import { db } from "@/lib/firebase/client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import React, { useEffect, useMemo, useState } from "react";

import {
  GoogleMap,
  Marker,
  DirectionsRenderer,
  useJsApiLoader,
  Circle,
} from "@react-google-maps/api";

type LatLng = { lat: number; lng: number };

type Truck = {
  id: string;
  alias?: string;
  status?: string;
  lastPosition?: { lat: number; lng: number; ts?: any };
};

type Station = {
  id: string;
  nombre?: string;
  name?: string;
  direccion?: string;
  geoFence?: {
    center?: { lat?: number; lng?: number };
    radiusM?: number;
    type?: "circle";
  };
};

type Cisterna = {
  id: string;
  nombre?: string;
  direccion?: string;
  geoFence?: {
    center?: { lat?: number; lng?: number };
    radiusM?: number;
    type?: "circle";
  };
  activa?: boolean;
};

type Order = {
  id: string;
  cisternaId?: string;
  stationId?: string;
  truckId?: string;
  status?: string;
  product?: string;
  litrosPlanificados?: number;
  createdAt?: any;
  updatedAt?: any;
  eta?: any;
};

function getCenter(obj: any): LatLng | null {
  const lat = obj?.geoFence?.center?.lat;
  const lng = obj?.geoFence?.center?.lng;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  return { lat, lng };
}

// ✅ Centro Perú (fallback)
const PERU_CENTER: LatLng = { lat: -9.189967, lng: -75.015152 };

export default function AdminMonitoreoPage() {
  return (
    <Guard allow={["admin"]}>
      <Inner />
    </Guard>
  );
}

function Inner() {
  const { role } = useUserRole();

  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [cisternas, setCisternas] = useState<Cisterna[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // ===== LISTENERS =====
  useEffect(() => {
    return onSnapshot(
      query(collection(db, "trucks"), orderBy("alias", "asc")),
      (snap) => setTrucks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })))
    );
  }, []);

  useEffect(() => {
    return onSnapshot(
      query(collection(db, "stations"), orderBy("nombre", "asc")),
      (snap) => setStations(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })))
    );
  }, []);

  useEffect(() => {
    return onSnapshot(
      query(collection(db, "cisternas"), orderBy("nombre", "asc")),
      (snap) => setCisternas(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })))
    );
  }, []);

  useEffect(() => {
    return onSnapshot(
      query(collection(db, "orders"), orderBy("createdAt", "desc")),
      (snap) => setOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })))
    );
  }, []);

  // ===== MAPS =====
  const stationById = useMemo(() => {
    const m = new Map<string, Station>();
    stations.forEach((s) => m.set(s.id, s));
    return m;
  }, [stations]);

  const cisternaById = useMemo(() => {
    const m = new Map<string, Cisterna>();
    cisternas.forEach((c) => m.set(c.id, c));
    return m;
  }, [cisternas]);

  const truckById = useMemo(() => {
    const m = new Map<string, Truck>();
    trucks.forEach((t) => m.set(t.id, t));
    return m;
  }, [trucks]);

  const activeOrders = useMemo(() => {
    return orders
      .filter((o) => (o.status ?? "").toLowerCase() !== "cerrado")
      .map((o) => {
        const station = o.stationId ? stationById.get(o.stationId) : undefined;
        const cisterna = o.cisternaId ? cisternaById.get(o.cisternaId) : undefined;
        const truck = o.truckId ? truckById.get(o.truckId) : undefined;
        return { order: o, station, cisterna, truck };
      });
  }, [orders, stationById, cisternaById, truckById]);

  return (
    <div>
      <Topbar role={role} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Monitoreo</h1>
        <p className="mt-1 text-slate-600 text-sm">
          Mapa general: cisternas + estaciones + camiones + rutas por orden activa.
        </p>

        <Card className="mt-5 p-4">
          <MonitoreoMapa
            trucks={trucks}
            stations={stations}
            cisternas={cisternas}
            activeOrders={activeOrders}
          />
        </Card>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {activeOrders.map(({ order, station, cisterna, truck }) => {
            const stName = station?.nombre ?? station?.name ?? order.stationId ?? "Sin estación";
            const ciName = cisterna?.nombre ?? order.cisternaId ?? "Sin cisterna";
            const trName = truck?.alias ?? order.truckId ?? "Sin camión";
            const status = order.status ?? "pendiente";

            return (
              <Card key={order.id} className="p-5">
                <div className="flex items-center justify-between">
                  <div className="font-semibold">{trName}</div>
                  <div className="text-sm text-slate-600">{status}</div>
                </div>

                <div className="mt-2 text-sm text-slate-700 space-y-1">
                  <div><span className="text-slate-600">Origen:</span> {ciName}</div>
                  <div><span className="text-slate-600">Destino:</span> {stName}</div>
                  <div><span className="text-slate-600">Producto:</span> {order.product ?? "-"}</div>
                  <div><span className="text-slate-600">Litros:</span> {order.litrosPlanificados ?? "-"}</div>
                  <div className="text-xs text-slate-500">OrderId: {order.id}</div>
                </div>
              </Card>
            );
          })}

          {activeOrders.length === 0 && (
            <Card className="p-5">
              <div className="text-slate-600 text-sm">No hay órdenes activas para mostrar.</div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

// =====================
// MAPA GRANDE (multi-cisterna) + ICONOS
// =====================
function MonitoreoMapa({
  trucks,
  stations,
  cisternas,
  activeOrders,
}: {
  trucks: Truck[];
  stations: Station[];
  cisternas: Cisterna[];
  activeOrders: Array<{ order: Order; station?: Station; cisterna?: Cisterna; truck?: Truck }>;
}) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  const { isLoaded } = useJsApiLoader({ id: "google-map-script", googleMapsApiKey: apiKey });

  const [dirsByOrder, setDirsByOrder] = useState<Record<string, google.maps.DirectionsResult>>({});

  // ✅ Si hay cisternas con centro, usa eso. Si no, arranca en Perú.
  const mapCenter = useMemo<LatLng>(() => {
    const c = cisternas.map(getCenter).find(Boolean) as LatLng | undefined;
    return c ?? PERU_CENTER;
  }, [cisternas]);

  const ordersSignature = useMemo(() => {
    return JSON.stringify(
      activeOrders.map((x) => ({
        id: x.order.id,
        o: getCenter(x.cisterna),
        d: getCenter(x.station),
      }))
    );
  }, [activeOrders]);

  useEffect(() => {
    if (!isLoaded) return;

    const valid = activeOrders
      .map((x) => ({ ...x, origin: getCenter(x.cisterna), dest: getCenter(x.station) }))
      .filter((x) => x.order?.id && x.origin && x.dest);

    if (valid.length === 0) {
      setDirsByOrder({});
      return;
    }

    const service = new google.maps.DirectionsService();
    let cancelled = false;

    (async () => {
      const next: Record<string, google.maps.DirectionsResult> = {};

      for (const item of valid) {
        const origin = item.origin as LatLng;
        const dest = item.dest as LatLng;

        const res = await new Promise<google.maps.DirectionsResult | null>((resolve) => {
          service.route(
            {
              origin: new google.maps.LatLng(origin.lat, origin.lng),
              destination: new google.maps.LatLng(dest.lat, dest.lng),
              travelMode: google.maps.TravelMode.DRIVING,
            },
            (result, status) => (status === "OK" && result ? resolve(result) : resolve(null))
          );
        });

        if (res) next[item.order.id] = res;
      }

      if (!cancelled) setDirsByOrder(next);
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, ordersSignature]);

  if (!apiKey) return <div>Falta NEXT_PUBLIC_GOOGLE_MAPS_API_KEY en tu .env</div>;
  if (!isLoaded) return <div className="h-[520px] w-full animate-pulse rounded-lg bg-slate-100" />;

  // ✅ ICONOS SEGUROS (sin usar "google" antes de tiempo)
  const g = typeof window !== "undefined" ? (window as any).google : null;

  const iconCisterna = g
    ? ({
        url: "https://maps.google.com/mapfiles/kml/shapes/water.png",
        scaledSize: new g.maps.Size(34, 34),
        anchor: new g.maps.Point(17, 34),
      } as google.maps.Icon)
    : undefined;

  const iconEstacion = g
    ? ({
        url: "https://maps.google.com/mapfiles/kml/shapes/gas_stations.png",
        scaledSize: new g.maps.Size(34, 34),
        anchor: new g.maps.Point(17, 34),
      } as google.maps.Icon)
    : undefined;

  const iconTruck = g
    ? ({
        url: "https://maps.google.com/mapfiles/kml/shapes/truck.png",
        scaledSize: new g.maps.Size(38, 38),
        anchor: new g.maps.Point(19, 38),
      } as google.maps.Icon)
    : undefined;

  const shortAlias = (s?: string) => (s ? String(s).slice(0, 3).toUpperCase() : "T");

  return (
    <div className="h-[520px] w-full overflow-hidden rounded-lg border border-slate-200">
      <GoogleMap
        mapContainerStyle={{ width: "100%", height: "100%" }}
        center={mapCenter}
        zoom={6} // ✅ Perú (zoom país). Si tenés puntos cerca, podés subir a 8/10.
        options={{
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
        }}
      >
        {/* Cisternas (C) */}
        {cisternas
          .map((c) => ({ c, center: getCenter(c) }))
          .filter((x) => x.center)
          .map(({ c, center }) => (
            <React.Fragment key={c.id}>
              <Marker
                position={center as LatLng}
                title={`Cisterna: ${c.nombre ?? c.id}`}
                icon={iconCisterna}
                label={{ text: "C", color: "#fff", fontWeight: "700", fontSize: "12px" }}
              />
              {c.geoFence?.radiusM ? (
                <Circle
                  center={center as LatLng}
                  radius={c.geoFence.radiusM}
                  options={{ fillOpacity: 0.06, strokeOpacity: 0.25 }}
                />
              ) : null}
            </React.Fragment>
          ))}

        {/* Estaciones (E) */}
        {stations
          .map((s) => ({ s, center: getCenter(s) }))
          .filter((x) => x.center)
          .map(({ s, center }) => (
            <React.Fragment key={s.id}>
              <Marker
                position={center as LatLng}
                title={`Estación: ${s.nombre ?? s.name ?? s.id}`}
                icon={iconEstacion}
                label={{ text: "E", color: "#fff", fontWeight: "700", fontSize: "12px" }}
              />
              {s.geoFence?.radiusM ? (
                <Circle
                  center={center as LatLng}
                  radius={s.geoFence.radiusM}
                  options={{ fillOpacity: 0.05, strokeOpacity: 0.2 }}
                />
              ) : null}
            </React.Fragment>
          ))}

        {/* Camiones */}
        {trucks
          .filter((t) => typeof t.lastPosition?.lat === "number" && typeof t.lastPosition?.lng === "number")
          .map((t) => (
            <Marker
              key={t.id}
              position={{ lat: t.lastPosition!.lat, lng: t.lastPosition!.lng }}
              title={`Camión: ${t.alias ?? t.id}`}
              icon={iconTruck}
              label={{ text: shortAlias(t.alias), color: "#111", fontWeight: "700", fontSize: "11px" }}
            />
          ))}

        {/* Rutas por orden */}
        {Object.entries(dirsByOrder).map(([orderId, dir]) => (
          <DirectionsRenderer
            key={orderId}
            directions={dir}
            options={{ suppressMarkers: true, preserveViewport: true }}
          />
        ))}
      </GoogleMap>
    </div>
  );
}
