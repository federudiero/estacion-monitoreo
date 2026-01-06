import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Control de Despacho",
  description: "Órdenes, monitoreo GPS, descarga, alertas y auditoría.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
