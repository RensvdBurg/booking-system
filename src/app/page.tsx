import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getActiveServices, OPENING_HOURS } from "@/lib/bookings";
import { formatPrice } from "@/lib/format";

const DAY_NAMES = ["Zondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag"];

export default function Home() {
  return (
    <main className="flex-1">
      <section className="bg-gradient-to-b from-indigo-50 to-white">
        <div className="mx-auto max-w-5xl px-6 py-24 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Plan je afspraak online
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
            Kies een dienst en een moment dat jou uitkomt. Binnen een minuut geregeld.
          </p>
          <Link
            href="/boeken"
            className="mt-8 inline-block rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white shadow hover:bg-indigo-500"
          >
            Afspraak maken
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-2xl font-bold text-slate-900">Onze diensten</h2>
        <Suspense fallback={<p className="mt-6 text-slate-500">Diensten laden…</p>}>
          <Services />
        </Suspense>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-20">
        <h2 className="text-2xl font-bold text-slate-900">Openingstijden</h2>
        <ul className="mt-6 max-w-sm divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {[1, 2, 3, 4, 5, 6, 0].map((day) => {
            const hours = OPENING_HOURS[day];
            return (
              <li key={day} className="flex justify-between px-4 py-2 text-sm">
                <span className="text-slate-700">{DAY_NAMES[day]}</span>
                <span className="font-medium text-slate-900">
                  {hours ? `${hours.open} – ${hours.close}` : "Gesloten"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

async function Services() {
  await connection();
  const services = getActiveServices();
  return (
    <div className="mt-6 grid gap-6 sm:grid-cols-3">
      {services.map((s) => (
        <div key={s.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">{s.name}</h3>
          <p className="mt-2 flex-1 text-sm text-slate-600">{s.description}</p>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-slate-500">{s.duration} minuten</span>
            <span className="font-semibold text-slate-900">{formatPrice(s.price)}</span>
          </div>
          <Link
            href={`/boeken?dienst=${s.id}`}
            className="mt-4 rounded-lg border border-indigo-600 py-2 text-center text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            Boek deze dienst
          </Link>
        </div>
      ))}
    </div>
  );
}
