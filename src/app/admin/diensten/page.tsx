import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getAllServices } from "@/lib/bookings";
import { formatPrice } from "@/lib/format";
import { AdminNav } from "../admin-nav";
import { toggleServiceAction } from "../actions";
import { ServiceForm } from "./service-form";

export const metadata: Metadata = { title: "Diensten beheren" };

export default function ServicesPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <AdminNav active="diensten" />
      <Suspense fallback={<p className="mt-8 text-slate-500">Laden…</p>}>
        <Services />
      </Suspense>
    </main>
  );
}

async function Services() {
  await requireAdmin();
  const services = getAllServices();

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Dienst</th>
              <th className="px-4 py-3">Duur</th>
              <th className="px-4 py-3">Prijs</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {services.map((s) => (
              <tr key={s.id} className={s.active ? "" : "text-slate-400"}>
                <td className="px-4 py-3">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-slate-500">{s.description}</div>
                </td>
                <td className="px-4 py-3">{s.duration} min</td>
                <td className="px-4 py-3">{formatPrice(s.price)}</td>
                <td className="px-4 py-3">{s.active ? "Actief" : "Uitgeschakeld"}</td>
                <td className="px-4 py-3 text-right">
                  <form action={toggleServiceAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      {s.active ? "Uitschakelen" : "Activeren"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ServiceForm />
    </div>
  );
}
