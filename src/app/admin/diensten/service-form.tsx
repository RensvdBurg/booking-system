"use client";

import { useActionState } from "react";
import { addService } from "../actions";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none";

export function ServiceForm() {
  const [state, action, pending] = useActionState(addService, {});

  return (
    <form action={action} className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="font-semibold text-slate-900">Nieuwe dienst</h2>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Naam</span>
        <input name="name" required className={inputClass} />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Omschrijving</span>
        <textarea name="description" rows={2} className={inputClass} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Duur (min)</span>
          <input name="duration" type="number" min={15} max={480} step={15} defaultValue={30} required className={inputClass} />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Prijs (€)</span>
          <input name="price" type="number" min={0} step="0.01" defaultValue={0} required className={inputClass} />
        </label>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
      >
        {pending ? "Opslaan…" : "Toevoegen"}
      </button>
    </form>
  );
}
