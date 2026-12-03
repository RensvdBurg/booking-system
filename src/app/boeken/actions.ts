"use server";

import { redirect } from "next/navigation";
import { createBooking, getAvailableSlots } from "@/lib/bookings";

export async function fetchSlots(serviceId: number, date: string) {
  return getAvailableSlots(serviceId, date);
}

export type BookingFormState = {
  error?: string;
  fields?: Record<string, string>;
};

export async function submitBooking(
  _prev: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  const fields = {
    serviceId: get("serviceId"),
    date: get("date"),
    startTime: get("startTime"),
    name: get("name"),
    email: get("email"),
    phone: get("phone"),
    notes: get("notes"),
  };

  if (!fields.serviceId || !fields.date || !fields.startTime) {
    return { error: "Kies een dienst, datum en tijd.", fields };
  }
  if (fields.name.length < 2) return { error: "Vul je naam in.", fields };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    return { error: "Vul een geldig e-mailadres in.", fields };
  }
  if (fields.phone && !/^[0-9+()\-\s]{6,20}$/.test(fields.phone)) {
    return { error: "Vul een geldig telefoonnummer in.", fields };
  }
  if (fields.notes.length > 500) {
    return { error: "Opmerking mag maximaal 500 tekens zijn.", fields };
  }

  const result = createBooking({
    serviceId: Number(fields.serviceId),
    date: fields.date,
    startTime: fields.startTime,
    name: fields.name.slice(0, 100),
    email: fields.email.slice(0, 200),
    phone: fields.phone,
    notes: fields.notes,
  });

  if ("error" in result) return { error: result.error, fields };
  redirect(`/boeken/bevestiging/${result.id}`);
}
