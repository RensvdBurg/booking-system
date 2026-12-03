import Link from "next/link";
import { logout } from "./actions";

export function AdminNav({ active }: { active: "boekingen" | "diensten" }) {
  const tab = (href: string, label: string, key: typeof active) => (
    <Link
      href={href}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
        active === key ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <h1 className="mr-4 text-2xl font-bold text-slate-900">Dashboard</h1>
        {tab("/admin", "Boekingen", "boekingen")}
        {tab("/admin/diensten", "Diensten", "diensten")}
      </div>
      <form action={logout}>
        <button type="submit" className="text-sm text-slate-500 hover:text-red-600">
          Uitloggen
        </button>
      </form>
    </div>
  );
}
