import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { BookingForm } from "./booking-form";
import { getActiveServices, MAX_DAYS_AHEAD, nowInNL, OPENING_HOURS } from "@/lib/bookings";

export const metadata: Metadata = { title: "Afspraak maken" };

export default function BookPage({ searchParams }: PageProps<"/boeken">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-bold text-slate-900">Afspraak maken</h1>
      <p className="mt-2 text-slate-600">Kies een dienst, een moment dat jou uitkomt en klaar.</p>
      <div className="mt-10">
        <Suspense fallback={<p className="text-slate-500">Laden…</p>}>
          <BookingSection searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function BookingSection({ searchParams }: { searchParams: PageProps<"/boeken">["searchParams"] }) {
  const { dienst } = await searchParams;
  await connection(); // data altijd vers per aanvraag

  const services = getActiveServices().map(({ id, name, description, duration, price }) => ({
    id,
    name,
    description,
    duration,
    price,
  }));

  const today = nowInNL().date;
  const days = Array.from({ length: Math.min(28, MAX_DAYS_AHEAD) }, (_, i) => {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return { date: d.toISOString().slice(0, 10), closed: OPENING_HOURS[d.getUTCDay()] === null };
  });

  return (
    <BookingForm
      services={services}
      days={days}
      initialServiceId={typeof dienst === "string" ? Number(dienst) : undefined}
    />
  );
}
