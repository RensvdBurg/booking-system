import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getBooking } from "@/lib/bookings";
import { formatDate } from "@/lib/format";

export default function ConfirmationPage({ params }: PageProps<"/boeken/bevestiging/[id]">) {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-16">
      <Suspense fallback={<p className="text-slate-500">Laden…</p>}>
        <Confirmation params={params} />
      </Suspense>
    </main>
  );
}

async function Confirmation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connection();
  const booking = getBooking(Number(id));
  if (!booking) notFound();

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">
        ✓
      </div>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Je afspraak staat gepland!</h1>
      <p className="mt-2 text-slate-600">Bedankt {booking.customer_name}, tot dan.</p>

      <dl className="mt-8 space-y-3 rounded-xl bg-slate-50 p-5 text-left text-sm">
        <Row label="Dienst" value={booking.service_name} />
        <Row label="Datum" value={formatDate(booking.date)} />
        <Row label="Tijd" value={`${booking.start_time} – ${booking.end_time}`} />
        <Row label="Reserveringsnummer" value={`#${booking.id}`} />
      </dl>

      <Link
        href="/"
        className="mt-8 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-500"
      >
        Terug naar home
      </Link>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  );
}
