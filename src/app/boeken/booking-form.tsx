"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { fetchSlots, submitBooking, type BookingFormState } from "./actions";
import { formatDate, formatPrice } from "@/lib/format";

type ServiceOption = {
  id: number;
  name: string;
  description: string;
  duration: number;
  price: number;
};

type Day = { date: string; closed: boolean };

export function BookingForm({
  services,
  days,
  initialServiceId,
}: {
  services: ServiceOption[];
  days: Day[];
  initialServiceId?: number;
}) {
  const [state, formAction, submitting] = useActionState<BookingFormState, FormData>(
    submitBooking,
    {},
  );

  const [serviceId, setServiceId] = useState<number | null>(
    services.some((s) => s.id === initialServiceId) ? initialServiceId! : null,
  );
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<string[] | null>(null);
  const [loadingSlots, startLoading] = useTransition();

  // Haal vrije tijden op zodra dienst en datum gekozen zijn, en opnieuw
  // na een mislukte poging (bijv. omdat het tijdslot net door iemand anders is geboekt).
  useEffect(() => {
    if (!serviceId || !date) return;
    startLoading(async () => {
      setSlots(await fetchSlots(serviceId, date));
    });
  }, [serviceId, date, state]);

  const service = services.find((s) => s.id === serviceId);

  return (
    <form action={formAction} className="space-y-10">
      {/* Stap 1: dienst */}
      <Step number={1} title="Kies een dienst">
        <div className="grid gap-3 sm:grid-cols-3">
          {services.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setServiceId(s.id);
                setTime(null);
                setSlots(null);
              }}
              className={`rounded-xl border p-4 text-left transition ${
                serviceId === s.id
                  ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600"
                  : "border-slate-200 bg-white hover:border-indigo-300"
              }`}
            >
              <div className="font-semibold text-slate-900">{s.name}</div>
              <div className="mt-1 text-sm text-slate-500">{s.description}</div>
              <div className="mt-3 flex justify-between text-sm font-medium text-slate-700">
                <span>{s.duration} min</span>
                <span>{formatPrice(s.price)}</span>
              </div>
            </button>
          ))}
        </div>
      </Step>

      {/* Stap 2: datum */}
      <Step number={2} title="Kies een datum" disabled={!service}>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {days.map((d) => {
            const dt = new Date(`${d.date}T00:00:00Z`);
            const selected = date === d.date;
            return (
              <button
                key={d.date}
                type="button"
                disabled={d.closed || !service}
                onClick={() => {
                  setDate(d.date);
                  setTime(null);
                  setSlots(null);
                }}
                className={`flex w-16 shrink-0 flex-col items-center rounded-xl border py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  selected
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white hover:border-indigo-300"
                }`}
              >
                <span className="text-xs uppercase">
                  {dt.toLocaleDateString("nl-NL", { weekday: "short", timeZone: "UTC" })}
                </span>
                <span className="text-lg font-semibold">{dt.getUTCDate()}</span>
                <span className="text-xs">
                  {dt.toLocaleDateString("nl-NL", { month: "short", timeZone: "UTC" })}
                </span>
              </button>
            );
          })}
        </div>
      </Step>

      {/* Stap 3: tijd */}
      <Step number={3} title="Kies een tijd" disabled={!date}>
        {!date ? (
          <p className="text-sm text-slate-500">Kies eerst een datum.</p>
        ) : loadingSlots || slots === null ? (
          <p className="text-sm text-slate-500">Beschikbare tijden laden…</p>
        ) : slots.length === 0 ? (
          <p className="text-sm text-slate-500">
            Geen tijden meer beschikbaar op deze dag. Kies een andere datum.
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {slots.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setTime(slot)}
                className={`rounded-lg border py-2 text-sm font-medium transition ${
                  time === slot
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white hover:border-indigo-300"
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        )}
      </Step>

      {/* Stap 4: gegevens */}
      <Step number={4} title="Jouw gegevens" disabled={!time}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Naam *" name="name" defaultValue={state.fields?.name} required />
          <Field
            label="E-mail *"
            name="email"
            type="email"
            defaultValue={state.fields?.email}
            required
          />
          <Field label="Telefoon" name="phone" type="tel" defaultValue={state.fields?.phone} />
          <label className="block sm:col-span-2">
            <span className="text-sm font-medium text-slate-700">Opmerking</span>
            <textarea
              name="notes"
              rows={3}
              maxLength={500}
              defaultValue={state.fields?.notes}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-600 focus:outline-none"
            />
          </label>
        </div>
      </Step>

      <input type="hidden" name="serviceId" value={serviceId ?? ""} />
      <input type="hidden" name="date" value={date ?? ""} />
      <input type="hidden" name="startTime" value={time ?? ""} />

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex flex-col gap-4 rounded-xl bg-slate-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm">
          {service && date && time ? (
            <>
              <div className="font-semibold">{service.name}</div>
              <div className="text-slate-300">
                {formatDate(date)} om {time} · {formatPrice(service.price)}
              </div>
            </>
          ) : (
            <span className="text-slate-300">Kies een dienst, datum en tijd.</span>
          )}
        </div>
        <button
          type="submit"
          disabled={!service || !date || !time || submitting}
          className="rounded-lg bg-indigo-500 px-6 py-3 font-semibold transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Bezig…" : "Bevestig reservering"}
        </button>
      </div>
    </form>
  );
}

function Step({
  number,
  title,
  disabled,
  children,
}: {
  number: number;
  title: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={disabled ? "pointer-events-none opacity-50" : ""}>
      <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold text-slate-900">
        <span className="flex size-7 items-center justify-center rounded-full bg-indigo-600 text-sm text-white">
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <input
        {...props}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-600 focus:outline-none"
      />
    </label>
  );
}
