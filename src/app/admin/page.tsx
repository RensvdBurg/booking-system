import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getBookings, getStats, type Booking, type BookingFilter } from "@/lib/bookings";
import { formatDate, formatPrice } from "@/lib/format";
import { AdminNav } from "./admin-nav";
import { removeBooking, updateStatus } from "./actions";

export const metadata: Metadata = { title: "Admin" };

const FILTERS: { key: BookingFilter; label: string }[] = [
  { key: "upcoming", label: "Komend" },
  { key: "today", label: "Vandaag" },
  { key: "past", label: "Verleden" },
  { key: "cancelled", label: "Geannuleerd" },
  { key: "all", label: "Alles" },
];

const STATUS_LABEL: Record<Booking["status"], { text: string; className: string }> = {
  confirmed: { text: "Bevestigd", className: "bg-green-100 text-green-800" },
  completed: { text: "Afgerond", className: "bg-slate-200 text-slate-700" },
  cancelled: { text: "Geannuleerd", className: "bg-red-100 text-red-700" },
};

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <AdminNav active="boekingen" />
      <Suspense fallback={<p className="mt-8 text-slate-500">Laden…</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = FILTERS.some((f) => f.key === sp.filter) ? (sp.filter as BookingFilter) : "upcoming";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const stats = getStats();
  const bookings = getBookings(filter, q);

  return (
    <>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Afspraken vandaag" value={stats.today} />
        <Stat label="Komende afspraken" value={stats.upcoming} />
        <Stat label="Geannuleerd (totaal)" value={stats.cancelled} />
        <Stat label="Verwachte omzet" value={formatPrice(stats.revenue)} />
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/60 p-1">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={{ pathname: "/admin", query: q ? { filter: f.key, q } : { filter: f.key } }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                filter === f.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="filter" value={filter} />
          <input
            name="q"
            defaultValue={q}
            placeholder="Zoek op naam, e-mail, telefoon…"
            className="w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-600 focus:outline-none"
          />
          <button className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white">
            Zoeken
          </button>
        </form>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {bookings.length === 0 ? (
          <p className="p-8 text-center text-slate-500">Geen boekingen gevonden.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Datum &amp; tijd</th>
                <th className="px-4 py-3">Klant</th>
                <th className="px-4 py-3">Dienst</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Acties</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <BookingRow key={b.id} booking={b} />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function BookingRow({ booking: b }: { booking: Booking }) {
  const status = STATUS_LABEL[b.status];
  return (
    <tr className="align-top">
      <td className="px-4 py-3 text-slate-400">{b.id}</td>
      <td className="px-4 py-3">
        <div className="font-medium capitalize text-slate-900">{formatDate(b.date)}</div>
        <div className="text-slate-500">
          {b.start_time} – {b.end_time}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="font-medium text-slate-900">{b.customer_name}</div>
        <a href={`mailto:${b.customer_email}`} className="block text-indigo-600 hover:underline">
          {b.customer_email}
        </a>
        {b.customer_phone && <div className="text-slate-500">{b.customer_phone}</div>}
        {b.notes && <div className="mt-1 max-w-xs italic text-slate-500">“{b.notes}”</div>}
      </td>
      <td className="px-4 py-3 text-slate-700">{b.service_name}</td>
      <td className="px-4 py-3">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>
          {status.text}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-2">
          {b.status === "confirmed" && (
            <>
              <StatusButton id={b.id} status="completed" label="Afgerond" />
              <StatusButton id={b.id} status="cancelled" label="Annuleren" danger />
            </>
          )}
          {b.status !== "confirmed" && <StatusButton id={b.id} status="confirmed" label="Herstellen" />}
          <form action={removeBooking}>
            <input type="hidden" name="id" value={b.id} />
            <button className="rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-red-50 hover:text-red-600">
              Verwijderen
            </button>
          </form>
        </div>
      </td>
    </tr>
  );
}

function StatusButton({
  id,
  status,
  label,
  danger,
}: {
  id: number;
  status: Booking["status"];
  label: string;
  danger?: boolean;
}) {
  return (
    <form action={updateStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button
        className={`rounded-md border px-2 py-1 text-xs font-medium ${
          danger
            ? "border-red-200 text-red-600 hover:bg-red-50"
            : "border-slate-200 text-slate-700 hover:bg-slate-50"
        }`}
      >
        {label}
      </button>
    </form>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
    </div>
  );
}
