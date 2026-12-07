"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, UserCheck, Star, ClipboardList, AlertTriangle } from "lucide-react";
import { Shell } from "@/components/shell";
import { Avatar, Empty, ErrorBox, Loading, Score, SectionTitle, StatCard, Status, Trend } from "@/components/ui";
import { Bars, ScoreLine } from "@/components/charts";
import { api } from "@/lib/api";
import type { Dashboard as Dash, Evaluation, Task } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { fmtDate, fmtDateTime, num, PRIORITY_FR, STATUS_FR } from "@/lib/roles";

const taskTone = (s: string) => STATUS_FR[s] ?? s;

function RecentEvals({ items }: { items: Evaluation[] }) {
  if (!items.length) return <Empty>Aucune évaluation récente.</Empty>;
  return <div className="activity-list">{items.map((e) => (
    <div className="activity-item" key={e.id}><Trend t={e.trend} />
      <div className="activity-copy"><b>{e.member_name ?? "Moi"} · {Number(e.previous_score).toFixed(1)} → {Number(e.new_score).toFixed(1)}</b>
        <p>{e.comment}</p><small>{e.evaluator_name} · {fmtDateTime(e.created_at)}</small></div></div>))}</div>;
}
function MyTasks({ tasks }: { tasks: Task[] }) {
  if (!tasks.length) return <Empty>Aucune tâche assignée.</Empty>;
  return <div className="activity-list">{tasks.map((t) => (
    <div className="activity-item" key={t.id}><div className="activity-copy"><b>{t.title}</b>
      <p>{t.cell?.name ?? "Général"} · priorité {PRIORITY_FR[t.priority]} · échéance {fmtDate(t.deadline)}</p></div>
      <Status>{taskTone(t.effective_status)}</Status></div>))}</div>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState<Dash | null>(null); const [err, setErr] = useState("");
  useEffect(() => { if (user) api.dashboard().then(setD).catch((e) => setErr(e.message)); }, [user]);
  return (
    <Shell title="Tableau de bord" subtitle="Bienvenue sur votre espace de gestion Codex Club.">
      <div className="welcome-row"><div><div className="eyebrow">ESPACE CLUBRH</div><h2>Bonjour {user?.full_name.split(" ")[0]} <span>✦</span></h2>
        <p>Voici les informations disponibles selon vos autorisations.</p></div></div>
      <ErrorBox>{err}</ErrorBox>
      {!d && !err && <Loading />}
      {d && (d.kind === "president" || d.kind === "rh") && (() => {
        const s = d.stats, t = s.totals;
        const cells = s.cells.map((c) => ({ name: c.name, Membres: c.members, "Note moyenne": num(c.avg_score) ?? 0 }));
        return <>
          <div className="stats-grid">
            <StatCard label={d.kind === "president" ? "Total des comptes" : "Membres ordinaires"} value={String(t.total)} change={`${t.members} membres · ${t.bureau} Bureau`} icon={Users} />
            <StatCard label="Comptes actifs" value={String(t.active)} change={`${t.inactive} inactifs`} icon={UserCheck} tone="green" />
            <StatCard label="Note moyenne (actifs)" value={t.avg_score === null ? "—" : `${Number(t.avg_score).toFixed(1)}/10`} icon={Star} tone="gold" />
            <StatCard label="Tâches en cours" value={String(d.pending_tasks)} change={`${s.tasks.overdue} en retard`} icon={ClipboardList} tone="blue" />
          </div>
          <div className="grid-2">
            <section className="panel"><SectionTitle title="Membres par cellule" />
              <Bars data={cells} xKey="name" series={[{ key: "Membres", name: "Membres", color: "#9200ad" }]} /></section>
            <section className="panel"><SectionTitle title="Évolution des évaluations (par semaine)" />
              {s.evaluation_trend.length ? <Bars data={s.evaluation_trend.map((w) => ({ week: w.week.slice(5), Hausses: w.up, Baisses: w.down }))} xKey="week"
                series={[{ key: "Hausses", name: "Hausses", color: "#27b77a" }, { key: "Baisses", name: "Baisses", color: "#d92d20" }]} /> : <Empty>Pas encore d'évaluations.</Empty>}</section>
          </div>
          <div className="grid-2">
            <section className="panel"><SectionTitle title="Répartition des notes" />
              <Bars data={Object.entries(s.distribution).map(([k, v]) => ({ tranche: k, Membres: v }))} xKey="tranche" series={[{ key: "Membres", name: "Membres", color: "#d89a22" }]} height={190} /></section>
            <section className="panel"><SectionTitle title="Membres à suivre (note ≤ 4)" />
              {d.follow_up.length === 0 ? <Empty>Aucun membre à suivre.</Empty> : <div className="activity-list">{d.follow_up.map((m) => (
                <div className="activity-item" key={m.id}><AlertTriangle size={16} color="#d28d23" /><div className="activity-copy"><Link className="link-cell" href={`/members/${m.id}`}>{m.full_name}</Link><p>{m.cell ?? "—"}</p></div><Score v={m.score} /></div>))}</div>}</section>
          </div>
          <div className="grid-2">
            <section className="panel"><SectionTitle title="Dernières évaluations" /><RecentEvals items={d.recent_evaluations} /></section>
            {d.recent_actions ? <section className="panel"><SectionTitle title="Actions administratives récentes" />
              <div className="activity-list">{d.recent_actions.map((a) => (<div className="activity-item" key={a.seq}><div className="activity-copy"><b>{a.action}</b><p>{a.actor_role ?? "Système"} → {a.target_type ?? "—"}</p><small>{fmtDateTime(a.created_at)}</small></div></div>))}</div></section>
              : <section className="panel"><SectionTitle title="Raccourcis" /><div className="activity-list"><Link className="text-action" href="/members">Gérer les membres →</Link><Link className="text-action" href="/evaluations">Nouvelle évaluation →</Link><Link className="text-action" href="/reports">Rapports RH →</Link></div></section>}
          </div>
        </>;
      })()}
      {d && (d.kind === "bureau" || d.kind === "member") && <>
        <div className="stats-grid">
          <StatCard label="Ma note actuelle" value={`${Number(d.history.current_score).toFixed(1)}/10`} change={d.history.previous_score !== null ? `Précédente : ${Number(d.history.previous_score).toFixed(1)}` : "Note initiale"} icon={Star} tone="gold" />
          <StatCard label="Évaluations reçues" value={String(d.history.count)} icon={UserCheck} tone="green" />
          <StatCard label="Mes tâches" value={String(d.my_tasks.length)} icon={ClipboardList} tone="blue" />
          <StatCard label="Cellule" value={user?.cell?.name ?? "—"} icon={Users} />
        </div>
        <div className="grid-2">
          <section className="panel"><SectionTitle title="Évolution de ma note" /><ScoreLine data={d.history.series.map((p) => ({ label: fmtDate(p.at), score: Number(p.score) }))} /></section>
          <section className="panel"><SectionTitle title="Mes tâches" /><MyTasks tasks={d.my_tasks} /></section>
        </div>
        <section className="panel"><SectionTitle title="Mes dernières évaluations" /><RecentEvals items={d.history.items.slice(0, 5)} />
          <Link href="/evaluations" className="text-action">Voir tout l'historique →</Link></section>
        {d.cell && <section className="panel" style={{ marginTop: 17 }}><SectionTitle title={`Ma cellule : ${d.cell.cell.name}`} />
          <p className="form-hint">{d.cell.stats.members} membres · note moyenne {d.cell.stats.avg_score ?? "—"} · {d.cell.stats.tasks.overdue} tâche(s) en retard. <Link className="text-action" href={`/cells/${d.cell.cell.id}`}>Ouvrir la cellule →</Link></p></section>}
      </>}
    </Shell>
  );
}
