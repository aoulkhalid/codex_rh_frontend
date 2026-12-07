"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, X, type LucideIcon } from "lucide-react";
import { num } from "@/lib/roles";

export function StatCard({ label, value, change, icon: Icon, tone = "purple" }: { label: string; value: string; change?: string; icon: LucideIcon; tone?: string }) {
  return (
    <div className="stat-card">
      <div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}><Icon size={19} /></div></div>
      <div className="stat-value">{value}</div>
      {change && <div className="stat-foot"><span>{change}</span></div>}
    </div>
  );
}
export function SectionTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="section-title"><h2>{title}</h2>{children}</div>;
}
const STATUS_CLASS: Record<string, string> = {
  Actif: "status-green", Terminée: "status-green", "En cours": "status-blue", Inactif: "status-gray", Annulée: "status-gray",
  "En retard": "status-red", "À faire": "status-orange",
};
export function Status({ children }: { children: string }) {
  return <span className={`status ${STATUS_CLASS[children] ?? "status-orange"}`}><i />{children}</span>;
}
export const Score = ({ v }: { v: string | number | null | undefined }) =>
  num(v) === null ? <span className="muted-text">—</span> : <b className="score">★ {Number(v).toFixed(1)}/10</b>;
export function Trend({ t }: { t: "up" | "down" | "flat" }) {
  return t === "up" ? <ArrowUpRight size={15} className="trend-up" /> : t === "down" ? <ArrowDownRight size={15} className="trend-down" /> : <Minus size={15} className="muted-text" />;
}
export const Avatar = ({ name }: { name: string }) => <div className="avatar avatar-soft">{name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase()}</div>;
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="state-message">{children}</p>;
export const Loading = ({ children = "Chargement..." }: { children?: React.ReactNode }) => <p className="state-message">{children}</p>;
export const ErrorBox = ({ children }: { children?: React.ReactNode }) => (children ? <p className="form-error">{children}</p> : null);

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="pager">
      <span>{total} résultat(s)</span>
      <div><button className="outline-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>Précédent</button>
        <span className="pager-n">{page} / {pages}</span>
        <button className="outline-btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>Suivant</button></div>
    </div>
  );
}

export function Modal({ title, children, onClose, wide }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className={`modal-card${wide ? " modal-wide" : ""}`}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-btn" aria-label="Fermer" onClick={onClose}><X size={17} /></button></div>
        {children}
      </section>
    </div>
  );
}

/** Confirmation for sensitive actions. The reason is mandatory and is stored in the permanent audit history. */
export function ReasonDialog({ title, intro, confirmLabel = "Confirmer", danger, onConfirm, onClose, children }: {
  children?: React.ReactNode; title: string; intro?: string; confirmLabel?: string; danger?: boolean; onConfirm: (reason: string) => Promise<void>; onClose: () => void;
}) {
  const [reason, setReason] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await onConfirm(reason.trim()); onClose(); } catch (x) { setErr(x instanceof Error ? x.message : "Action impossible."); setBusy(false); }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={go}>
        {intro && <p className="form-hint">{intro}</p>}
        {children}
        <label>Motif (obligatoire — conservé dans l'historique)</label>
        <textarea className="form-input form-area" required minLength={3} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
        <ErrorBox>{err}</ErrorBox>
        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Annuler</button>
          <button className={danger ? "primary-btn danger-btn" : "primary-btn"} disabled={busy || reason.trim().length < 3}>{busy ? "..." : confirmLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

const ToastCtx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState("");
  const show = useCallback((m: string) => { setMsg(m); setTimeout(() => setMsg((cur) => (cur === m ? "" : cur)), 3500); }, []);
  return <ToastCtx.Provider value={show}>{children}{msg && <div className="toast" role="status">{msg}</div>}</ToastCtx.Provider>;
}
