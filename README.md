# Dispatch Control Web (Next.js + TS + Tailwind + Firebase)

Sistema web centralizado para control de despacho (órdenes, monitoreo GPS, control de descarga y alertas).
Sin app para choferes.

## 1) Requisitos
- Node 18+ (recomendado 20+)
- Firebase project (Auth + Firestore)

## 2) Instalación
```bash
npm install
cp .env.example .env.local
npm run dev
```

## 3) Firebase (pasos)
1. Crear un proyecto en Firebase
2. Activar Authentication (Email/Password)
3. Crear Firestore Database
4. Cargar variables en `.env.local` (Client SDK)

## 4) Roles
Los roles se guardan en `users/{uid}`:
- `role: "admin" | "estacion"`
- si `role==="estacion"` -> `stationId`

Este proyecto incluye una pantalla simple de "bootstrap admin" para crear el primer admin (ver `src/app/admin/bootstrap/page.tsx`).
Luego los admins pueden crear estaciones y usuarios estación.

## 5) Webhook GPS
Endpoint:
- `POST /api/webhooks/gps`

Body ejemplo:
```json
{
  "truckId":"TRUCK_001",
  "lat":-31.42,
  "lng":-64.18,
  "ts":"2025-12-15T15:30:00Z"
}
```

Si seteás `GPS_WEBHOOK_SECRET` en `.env.local`, enviá header:
- `x-webhook-secret: <secret>`

## 6) Firestore Rules (sugeridas)
Ver `firestore.rules` como base. Ajustalas a tu operación.

## 7) Qué falta para producción (normal)
- Integración real con proveedor GPS (adaptar payload / autenticación)
- Integración real con PVO (si tiene API)
- Notificaciones email/WhatsApp (canal a definir)
- Índices Firestore para reportes
- Auditoría más estricta y logs
