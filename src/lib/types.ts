export type Role = "admin" | "estacion";

export type GeoFence =
  | { type: "circle"; center: { lat: number; lng: number }; radiusM: number };

export type Station = {
  id: string;
  nombre: string;
  direccion?: string;
  geoFence?: GeoFence | null;
};

export type Truck = {
  id: string;
  alias: string;
  patente?: string;
  gpsProviderId?: string;
  lastPosition?: { lat: number; lng: number; ts: string } | null;

  // === CISTERNA / UNIDAD (dominio) ===
  // Cantidad de compartimientos del tanque.
  compartimientosCount?: number | null;
  // Capacidad por compartimiento (en galones).
  compartimientoCapacidadGal?: number | null;
  // Últimos presintos cargados (1 por compartimiento + 1 extra por cisterna).
  presintos?:
    | {
        extra?: string | null;
        compartimientos?: Array<string | null>;
      }
    | null;
};

export type OrderStatus = "pendiente" | "en_viaje" | "llegado" | "cerrado" | "cancelado";

export type Order = {
  id: string;
  createdAt: string;
  createdByUid: string;
  // Planta (origen)
  cisternaId?: string | null;
  truckId: string;
  stationId: string;
  product: string;
  litrosPlanificados: number;
  status: OrderStatus;
  eta?: string | null;
  departureAt?: string | null;
  arrivalAt?: string | null;
  closedAt?: string | null;
  auditLocked?: boolean;
  routePlanned?: { polyline?: string; distanceKm?: number; durationMin?: number } | null;

  // Presintos declarados al despachar (snapshot del momento)
  presintos?:
    | {
        extra?: string | null;
        compartimientos?: Array<string | null>;
      }
    | null;

  // descarga
  litrosRecibidos?: number | null;
  diffLitros?: number | null;
  descarga?: {
    tanque?: string | null;
    medicionAntes?: number | null;
    medicionDespues?: number | null;
    observaciones?: string | null;
  } | null;
};

export type OrderEventType =
  | "CREATED"
  | "GPS_POS"
  | "GPS_EXIT"
  | "GPS_ARRIVE"
  | "DELAY"
  | "DEVIATION"
  | "CLOSE"
  | "EDIT";

export type OrderEvent = {
  id: string;
  ts: string;
  type: OrderEventType;
  by: "system" | string; // uid
  meta?: Record<string, unknown>;
};

export type AlertType = "EXIT" | "ARRIVE" | "DELAY" | "DEVIATION" | "NOT_CLOSED" | "LITERS_DIFF";

export type Alert = {
  id: string;
  createdAt: string;
  type: AlertType;
  severity: "info" | "warn" | "critical";
  status: "open" | "ack" | "closed";
  orderId: string;
  truckId: string;
  stationId: string;
  message: string;
};
