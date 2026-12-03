import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

// De database staat in /data/booking.db (staat in .gitignore).
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "booking.db");

declare global {
  // Hergebruik dezelfde verbinding tijdens hot reloads in development.
  var __bookingDb: DatabaseSync | undefined;
}

function createDb() {
  mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      description TEXT    NOT NULL DEFAULT '',
      duration    INTEGER NOT NULL,          -- minuten
      price       INTEGER NOT NULL,          -- centen
      active      INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      service_id     INTEGER NOT NULL REFERENCES services(id),
      date           TEXT    NOT NULL,       -- YYYY-MM-DD
      start_time     TEXT    NOT NULL,       -- HH:MM
      end_time       TEXT    NOT NULL,       -- HH:MM
      customer_name  TEXT    NOT NULL,
      customer_email TEXT    NOT NULL,
      customer_phone TEXT    NOT NULL DEFAULT '',
      notes          TEXT    NOT NULL DEFAULT '',
      status         TEXT    NOT NULL DEFAULT 'confirmed', -- confirmed | cancelled | completed
      created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
  `);

  const { count } = db.prepare("SELECT COUNT(*) AS count FROM services").get() as {
    count: number;
  };
  if (count === 0) {
    const insert = db.prepare(
      "INSERT INTO services (name, description, duration, price) VALUES (?, ?, ?, ?)",
    );
    insert.run("Kennismakingsgesprek", "Vrijblijvend gesprek om je wensen te bespreken.", 30, 0);
    insert.run("Adviesgesprek", "Persoonlijk advies van een van onze specialisten.", 60, 4500);
    insert.run("Uitgebreide sessie", "Een complete sessie inclusief uitwerking.", 90, 8500);
  }

  return db;
}

export const db = globalThis.__bookingDb ?? createDb();
if (process.env.NODE_ENV !== "production") globalThis.__bookingDb = db;
