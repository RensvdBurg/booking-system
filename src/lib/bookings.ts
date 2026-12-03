import "server-only";
import { db } from "./db";

// ---------- Instellingen van het bedrijf ----------

// Openingstijden per weekdag (0 = zondag). null = gesloten.
export const OPENING_HOURS: Record<number, { open: string; close: string } | null> = {
  0: null,
  1: { open: "09:00", close: "17:00" },
  2: { open: "09:00", close: "17:00" },
  3: { open: "09:00", close: "17:00" },
  4: { open: "09:00", close: "17:00" },
  5: { open: "09:00", close: "17:00" },
  6: { open: "10:00", close: "14:00" },
};
const SLOT_STEP_MINUTES = 30;
export const MAX_DAYS_AHEAD = 60;

// ---------- Types ----------

export type Service = {
  id: number;
  name: string;
  description: string;
  duration: number;
  price: number;
  active: number;
};

export type BookingStatus = "confirmed" | "cancelled" | "completed";

export type Booking = {
  id: number;
  service_id: number;
  service_name: string;
  date: string;
  start_time: string;
  end_time: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  notes: string;
  status: BookingStatus;
  created_at: string;
};

// ---------- Hulpfuncties ----------

export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Huidige datum/tijd in Nederland, als "YYYY-MM-DD" en minuten sinds middernacht. */
export function nowInNL() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function isValidDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(date);
}

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

function daysBetween(from: string, to: string) {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000,
  );
}

// ---------- Diensten ----------

export function getActiveServices(): Service[] {
  return db.prepare("SELECT * FROM services WHERE active = 1 ORDER BY duration").all() as Service[];
}

export function getAllServices(): Service[] {
  return db.prepare("SELECT * FROM services ORDER BY active DESC, name").all() as Service[];
}

export function getService(id: number): Service | undefined {
  return db.prepare("SELECT * FROM services WHERE id = ?").get(id) as Service | undefined;
}

// ---------- Beschikbaarheid ----------

/** Alle vrije starttijden voor een dienst op een datum. */
export function getAvailableSlots(serviceId: number, date: string): string[] {
  const service = getService(serviceId);
  if (!service || !service.active || !isValidDate(date)) return [];

  const today = nowInNL();
  const ahead = daysBetween(today.date, date);
  if (ahead < 0 || ahead > MAX_DAYS_AHEAD) return [];

  const hours = OPENING_HOURS[weekday(date)];
  if (!hours) return [];

  const taken = db
    .prepare(
      "SELECT start_time, end_time FROM bookings WHERE date = ? AND status != 'cancelled'",
    )
    .all(date) as { start_time: string; end_time: string }[];

  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);
  const slots: string[] = [];

  for (let start = open; start + service.duration <= close; start += SLOT_STEP_MINUTES) {
    const end = start + service.duration;
    if (ahead === 0 && start <= today.minutes) continue; // tijd is al voorbij
    const overlaps = taken.some(
      (b) => start < toMinutes(b.end_time) && end > toMinutes(b.start_time),
    );
    if (!overlaps) slots.push(toTime(start));
  }
  return slots;
}

// ---------- Boekingen ----------

export type NewBooking = {
  serviceId: number;
  date: string;
  startTime: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
};

/**
 * Maakt een boeking aan. node:sqlite is synchroon, dus de controle op een
 * vrij tijdslot en het opslaan gebeuren zonder dat een andere aanvraag ertussen kan komen.
 */
export function createBooking(input: NewBooking): { id: number } | { error: string } {
  const service = getService(input.serviceId);
  if (!service || !service.active) return { error: "Deze dienst bestaat niet (meer)." };

  if (!getAvailableSlots(service.id, input.date).includes(input.startTime)) {
    return { error: "Dit tijdslot is helaas niet meer beschikbaar. Kies een andere tijd." };
  }

  const endTime = toTime(toMinutes(input.startTime) + service.duration);
  const result = db
    .prepare(
      `INSERT INTO bookings
         (service_id, date, start_time, end_time, customer_name, customer_email, customer_phone, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      service.id,
      input.date,
      input.startTime,
      endTime,
      input.name,
      input.email,
      input.phone,
      input.notes,
    );
  return { id: Number(result.lastInsertRowid) };
}

const BOOKING_SELECT = `
  SELECT b.*, s.name AS service_name
  FROM bookings b JOIN services s ON s.id = b.service_id`;

export function getBooking(id: number): Booking | undefined {
  return db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id) as Booking | undefined;
}

export type BookingFilter = "upcoming" | "today" | "past" | "cancelled" | "all";

export function getBookings(filter: BookingFilter, search = ""): Booking[] {
  const today = nowInNL().date;
  const where: string[] = [];
  const params: string[] = [];

  switch (filter) {
    case "upcoming":
      where.push("b.date >= ? AND b.status = 'confirmed'");
      params.push(today);
      break;
    case "today":
      where.push("b.date = ?");
      params.push(today);
      break;
    case "past":
      where.push("b.date < ? AND b.status != 'cancelled'");
      params.push(today);
      break;
    case "cancelled":
      where.push("b.status = 'cancelled'");
      break;
  }
  if (search) {
    where.push("(b.customer_name LIKE ? OR b.customer_email LIKE ? OR b.customer_phone LIKE ?)");
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const order = filter === "past" || filter === "cancelled" ? "DESC" : "ASC";
  const sql = `${BOOKING_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY b.date ${order}, b.start_time ${order}`;
  return db.prepare(sql).all(...params) as Booking[];
}

export function getStats() {
  const today = nowInNL().date;
  const one = (sql: string, ...params: string[]) =>
    (db.prepare(sql).get(...params) as { n: number }).n;

  return {
    today: one("SELECT COUNT(*) AS n FROM bookings WHERE date = ? AND status != 'cancelled'", today),
    upcoming: one(
      "SELECT COUNT(*) AS n FROM bookings WHERE date >= ? AND status = 'confirmed'",
      today,
    ),
    cancelled: one("SELECT COUNT(*) AS n FROM bookings WHERE status = 'cancelled'"),
    revenue: one(
      `SELECT COALESCE(SUM(s.price), 0) AS n FROM bookings b JOIN services s ON s.id = b.service_id
       WHERE b.status != 'cancelled' AND b.date >= ?`,
      today,
    ),
  };
}

export function setBookingStatus(id: number, status: BookingStatus) {
  db.prepare("UPDATE bookings SET status = ? WHERE id = ?").run(status, id);
}

export function deleteBooking(id: number) {
  db.prepare("DELETE FROM bookings WHERE id = ?").run(id);
}

// ---------- Diensten beheren ----------

export function createService(s: Omit<Service, "id" | "active">) {
  db.prepare("INSERT INTO services (name, description, duration, price) VALUES (?, ?, ?, ?)").run(
    s.name,
    s.description,
    s.duration,
    s.price,
  );
}

export function toggleService(id: number) {
  db.prepare("UPDATE services SET active = 1 - active WHERE id = ?").run(id);
}
