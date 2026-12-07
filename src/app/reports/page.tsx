"use client";
import { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { Shell } from "@/components/shell";
import { Empty, ErrorBox, Loading, Score, SectionTitle, StatCard, useToast } from "@/components/ui";
import { Bars } from "@/components/charts";
import { Users, Star, ClipboardList, UserCheck } from "lucide-react";
import { api } from "@/lib/api";
import type { Cell, Stats } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { isAdmin, num } from "@/lib/roles";

export default function Reports() {
  const { user } = useAuth(); const toast = useToast();
  const [s, setS] = useState<Stats | null>(null); const [cells, setCells] = useState<Cell[]>([]); const [err, setErr] = useState("");
  const [cell, setCell] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  useEffect(() => { if (isAdmin(user)) api.cells().then(setCells).catch(() => {}); }, [user]);
  useEffect(() => {
    if (!isAdmin(user)) return;
    setErr("");
    api.report({ cell_id: cell || undefined, date_from: from ? new Date(from).toISOString() : undefined, date_to: to ? new Date(to + "T23:59:59").toISOString() : undefined }).then(setS).catch((e) => setErr(e.message));
  }, [user, cell, from, to]);
  async function dl(kind: "members" | "evaluations" | "tasks") { try { await api.downloadCsv(kind); toast("Export généré (action enregistrée dans l'historique)."); } catch (e) { setErr(e instanceof Error ? e.message : "Export impossible."); } }

  if (user && !isAdmin(user)) return <Shell title="Rapports" subtitle="Accès restreint"><p className="form-error">Les rapports sont réservés au Président et au Responsable RH.</p></Shell>;
  return (
    <Shell title="Rapports & analyses" subtitle="Performance du club, des cellules et des membres.">
      <div className="page-heading no-print"><div><h2>Rapports</h2><p>{user?.role_code === "president" ? "Données du club (membres et Bureau)." : "Données des membres ordinaires uniquement."}</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="outline-btn" onClick={() => dl("members")}><Download size={15} /> Membres (CSV)</button>
          <button className="outline-btn" onClick={() => dl("evaluations")}><Download size={15} /> Évaluations (CSV)</button>
          <button className="outline-btn" onClick={() => dl("tasks")}><Download size={15} /> Tâches (CSV)</button>
          <button className="primary-btn" onClick={() => window.print()}><Printer size={15} /> Imprimer / PDF</button></div></div>
      <div className="filters no-print">
        <select className="filter-select" value={cell} onChange={(e) => setCell(e.target.value)}><option value="">Toutes les cellules</option>{cells.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <label className="muted-text" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>Du <input className="form-input" type="date" style={{ width: 150 }} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="muted-text" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>au <input className="form-input" type="date" style={{ width: 150 }} value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <ErrorBox>{err}</ErrorBox>{!s && !err && <Loading />}
      {s && <>
        <div className="stats-grid">
          <StatCard label="Comptes" value={String(s.totals.total)} change={`${s.totals.active} actifs · ${s.totals.inactive} inactifs`} icon={Users} />
          <StatCard label="Note moyenne" value={s.totals.avg_score === null ? "—" : `${Number(s.totals.avg_score).toFixed(1)}/10`} icon={Star} tone="gold" />
          <StatCard label="Tâches terminées" value={s.tasks.total ? `${Math.round((s.tasks.completed / s.tasks.total) * 100)} %` : "—"} change={`${s.tasks.completed}/${s.tasks.total}`} icon={ClipboardList} tone="green" />
          <StatCard label="Tâches en retard" value={String(s.tasks.overdue)} change={`${s.tasks.open} en cours`} icon={UserCheck} tone="blue" />
        </div>
        <div className="grid-2">
          <section className="panel"><SectionTitle title="Performance par cellule (note moyenne)" />
            <Bars data={s.cells.map((c) => ({ name: c.name, "Note moyenne": num(c.avg_score) ?? 0 }))} xKey="name" series={[{ key: "Note moyenne", name: "Note moyenne", color: "#9200ad" }]} /></section>
          <section className="panel"><SectionTitle title="Complétion des tâches par cellule" />
            <Bars data={s.tasks_by_cell.map((c) => ({ name: c.name, Terminées: c.completed, "En retard": c.overdue, Total: c.total }))} xKey="name"
              series={[{ key: "Total", name: "Total", color: "#d8c4e0" }, { key: "Terminées", name: "Terminées", color: "#27b77a" }, { key: "En retard", name: "En retard", color: "#d92d20" }]} /></section>
        </div>
        <div className="grid-2">
          <section className="panel"><SectionTitle title="Répartition des notes" /><Bars data={Object.entries(s.distribution).map(([k, v]) => ({ tranche: k, Comptes: v }))} xKey="tranche" series={[{ key: "Comptes", name: "Comptes", color: "#d89a22" }]} height={190} /></section>
          <section className="panel"><SectionTitle title="Évaluations par catégorie" />
            {s.evaluations_by_category.length === 0 ? <Empty>Aucune évaluation sur la période.</Empty> : <div className="table-wrap"><table><thead><tr><th>CATÉGORIE</th><th>NOMBRE</th><th>VARIATION MOYENNE</th></tr></thead><tbody>
              {s.evaluations_by_category.map((c) => <tr key={c.category}><td>{c.category}</td><td>{c.n}</td><td>{c.avg_delta === null ? "—" : (c.avg_delta > 0 ? "+" : "") + Number(c.avg_delta).toFixed(2)}</td></tr>)}</tbody></table></div>}</section>
        </div>
        <div className="grid-2">
          <section className="panel"><SectionTitle title="Meilleures notes" />{s.top.map((m) => <div className="activity-item" key={m.id}><div className="activity-copy"><b>{m.full_name}</b><p>{m.cell ?? "—"}</p></div><Score v={m.score} /></div>)}</section>
          <section className="panel"><SectionTitle title="Notes les plus basses (à suivre)" />{s.bottom.map((m) => <div className="activity-item" key={m.id}><div className="activity-copy"><b>{m.full_name}</b><p>{m.cell ?? "—"}</p></div><Score v={m.score} /></div>)}</section>
        </div>
        <p className="form-hint no-print">Les commentaires d'évaluation étant privés, l'export « Évaluations » est réservé au Président et au Responsable RH. Chaque export est enregistré dans l'historique d'audit.</p>
      </>}
    </Shell>
  );
}
