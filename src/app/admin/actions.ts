"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, createSession, deleteSession, requireAdmin } from "@/lib/auth";
import {
  createService,
  deleteBooking,
  setBookingStatus,
  toggleService,
  type BookingStatus,
} from "@/lib/bookings";

// ---------- Inloggen ----------

export async function login(
  _prev: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) {
    // Kleine vertraging maakt wachtwoord raden lastiger.
    await new Promise((r) => setTimeout(r, 500));
    return { error: "Onjuist wachtwoord." };
  }
  await createSession();
  redirect("/admin");
}

export async function logout() {
  await deleteSession();
  redirect("/admin/login");
}

// ---------- Boekingen ----------
// Server actions zijn publieke endpoints: controleer dus altijd opnieuw of de gebruiker admin is.

const STATUSES: BookingStatus[] = ["confirmed", "cancelled", "completed"];

export async function updateStatus(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status")) as BookingStatus;
  if (!Number.isInteger(id) || !STATUSES.includes(status)) return;
  setBookingStatus(id, status);
  revalidatePath("/admin");
}

export async function removeBooking(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  deleteBooking(id);
  revalidatePath("/admin");
}

// ---------- Diensten ----------

export async function addService(
  _prev: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const duration = Number(formData.get("duration"));
  const price = Math.round(Number(String(formData.get("price") ?? "0").replace(",", ".")) * 100);

  if (name.length < 2) return { error: "Vul een naam in." };
  if (!Number.isInteger(duration) || duration < 15 || duration > 480 || duration % 15 !== 0) {
    return { error: "Duur moet tussen 15 en 480 minuten zijn, in stappen van 15." };
  }
  if (!Number.isFinite(price) || price < 0) return { error: "Vul een geldige prijs in." };

  createService({ name, description, duration, price });
  revalidatePath("/admin/diensten");
  return {};
}

export async function toggleServiceAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  toggleService(id);
  revalidatePath("/admin/diensten");
}
