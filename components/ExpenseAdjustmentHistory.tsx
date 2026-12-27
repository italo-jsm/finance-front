"use client";

import { useState } from "react";
import { expensesApiUrl } from "../lib/config";

const reasons = {
  CONFIRMATION: "Boleto confirmado", PROPAGATION: "Estimativa atualizada por outra parcela",
  RECALCULATION: "Média recalculada", RULE_CHANGE: "Regra atualizada",
  CANCELLATION: "Geração cancelada", RESUMPTION: "Geração retomada",
};

type Event = {
  changedAt: string;
  previousAmount: number;
  newAmount: number;
  reason: keyof typeof reasons;
};

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function ExpenseAdjustmentHistory({ id, getAccessToken, originalAmount, index }: {
  id: string;
  getAccessToken: () => Promise<string>;
  originalAmount?: number;
  index?: string | null;
}) {
  const [events, setEvents] = useState<Event[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  async function load() {
    if (state === "loading") return;
    if (events) { setEvents(null); return; }
    setState("loading");
    try {
      const token = await getAccessToken();
      const response = await fetch(`${expensesApiUrl}/${encodeURIComponent(id)}/adjustments`, {
        cache: "no-store", headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setEvents(await response.json());
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return <div className="min-w-0 text-left text-sm">
    <button type="button" aria-expanded={!!events} disabled={state === "loading"} onClick={load}
      className="min-h-11 font-semibold text-blue-800 underline dark:text-blue-200">
      {state === "loading" ? "Carregando…" : events ? "Ocultar reajustes" : "Histórico de reajustes"}
    </button>
    {state === "error" && <p role="alert">Não foi possível consultar os reajustes. Tente novamente.</p>}
    {events && <div className="space-y-1 pb-2">
      <p>Valor original {originalAmount == null ? "—" : brl.format(originalAmount)}{index && ` · ${index === "OTHER" ? "Outro índice" : index}`}</p>
      {!events.length && <p>Nenhum reajuste registrado.</p>}
      <ol>{events.map((event,i) => <li key={i} className="border-t border-slate-200 py-2">
        {new Date(event.changedAt).toLocaleString("pt-BR")} · {reasons[event.reason]}
        <div>{brl.format(event.previousAmount)} → {brl.format(event.newAmount)}</div>
      </li>)}</ol>
    </div>}
  </div>;
}
