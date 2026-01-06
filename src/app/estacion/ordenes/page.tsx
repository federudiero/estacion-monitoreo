"use client";

import { Guard } from "@/lib/auth/guard";
import { Topbar } from "@/components/Topbar";
import { useUserRole } from "@/lib/auth/useUserRole";
import { Card } from "@/components/ui/Card";
import { useEffect, useState } from "react";
import Link from "next/link";
import { listOrdersForStation } from "@/lib/firestore/orders";

export default function EstacionOrdenesPage() {
  return (
    <Guard allow={["estacion"]}>
      <Inner />
    </Guard>
  );
}

function Inner() {
  const { role, stationId } = useUserRole();
  const [orders, setOrders] = useState<any[]>([]);

  const refresh = async () => {
    if (!stationId) return;
    const o = await listOrdersForStation(stationId);
    setOrders(o);
  };

  useEffect(() => { refresh(); }, [stationId]);

  return (
    <div>
      <Topbar role={role} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Órdenes (Estación)</h1>
        <p className="mt-1 text-slate-600 text-sm">Solo ves órdenes asignadas a tu estación.</p>

        <Card className="mt-5 p-5">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-slate-600">
                <tr>
                  <th className="py-2">Estado</th>
                  <th className="py-2">Producto</th>
                  <th className="py-2">Litros</th>
                  <th className="py-2">Acción</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-slate-100">
                    <td className="py-2 font-medium">{o.status}</td>
                    <td className="py-2">{o.product}</td>
                    <td className="py-2">{o.litrosPlanificados}</td>
                    <td className="py-2">
                      <Link className="underline" href={`/estacion/ordenes/${o.id}`}>Abrir</Link>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td colSpan={4} className="py-4 text-slate-500">Sin órdenes.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
