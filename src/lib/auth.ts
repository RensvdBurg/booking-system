import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE_NAME = "admin_session";
const SESSION_HOURS = 8;

function env(name: "ADMIN_PASSWORD" | "SESSION_SECRET") {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} ontbreekt. Zet deze in .env.local (zie .env.example).`);
  }
  return value;
}

const sign = (value: string) =>
  createHmac("sha256", env("SESSION_SECRET")).update(value).digest("base64url");

function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export function checkPassword(password: string) {
  return safeEqual(password, env("ADMIN_PASSWORD"));
}

/** Zet een ondertekende sessie-cookie: "<verloopt-op>.<handtekening>". */
export async function createSession() {
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = String(expires);
  (await cookies()).set(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE_NAME);
}

export async function isAdmin() {
  const cookie = (await cookies()).get(COOKIE_NAME)?.value;
  if (!cookie) return false;
  const [payload, signature] = cookie.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;
  return Number(payload) > Date.now();
}

/** Gebruik dit in elke admin-pagina én elke admin server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
