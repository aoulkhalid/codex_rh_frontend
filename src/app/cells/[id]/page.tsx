"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Shell } from "@/components/shell";
import { Avatar, Empty, ErrorBox, Loading, Score, SectionTitle, StatCard, Status } from "@/components/ui";
import { Users, Star, ClipboardList, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import type { CellOverview } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { fmtDate, fmtDateTime, isAdmin, PRIORITY_FR, STATUS_FR } from "@/lib/roles";

export default function CellPage() {
  const { id } = useParams<{ id: string }>(); const { user } = useAuth();
  const [o, setO] = useState<CellOverview | null>(null); const [err, setErr] = useState("");
  useEffect(() => { if (user) api.cellOverview(Number(id)).then(setO).catch((e) => setErr(e.message)); }, [id, user]);
  if (err) return <Shell title="Cellule" subtitle=""><ErrorBox>{err}</ErrorBox><Link className="text-action" href="/cells">← Cellules</Link></Shell>;
  if (!o) return <Shell title="Cellule" subtitle=""><Loading /></Shell>;
  const t = o.stats.tasks;
  return (
    <Shell title={`Cellule ${o.cell.name}`} subtitle={o.cell.description}>
      <Link href="/cells" className="text-action" style={{ marginBottom: 14, display: "inline-flex" }}><ArrowLeft size={14} /> Cellules</Link>
      <div className="stats-grid">
        <StatCard label="Responsable" value={o.responsible?.full_name ?? "—"} icon={Users} />
        <StatCard label="Membres" value={String(o.stats.members)} change={`${o.stats.active} actifs`} icon={Users} tone="green" />
        <StatCard label="Note moyenne" value={o.stats.avg_score === null ? "—" : `${Number(o.stats.avg_score).toFixed(1)}/10`} icon={Star} tone="gold" />
        <StatCard label="Tâches" value={`${t.completed}/${t.total}`} change={`${t.overdue} en retard`} icon={t.overdue ? AlertTriangle : ClipboardList} tone="blue" />
      </div>
      <div className="grid-2">
        <section className="panel"><SectionTitle title="Membres" />
          <div className="table-wrap"><table><tbody>{o.members.map((m) => (<tr key={m.id}><td><div className="member-cell"><Avatar name={m.full_name} />
            <div>{isAdmin(user) ? <Link className="link-cell" href={`/members/${m.id}`}>{m.full_name}</Link> : <b>{m.full_name}</b>}{m.email && <small>{m.email}</small>}</div></div></td>
            {m.score !== null && <td><Score v={m.score} /></td>}<td><Status>{m.status === "active" ? "Actif" : "Inactif"}</Status></td></tr>))}</tbody></table>
            {o.members.length === 0 && <Empty>Aucun membre.</Empty>}</div></section>
        <section className="panel"><SectionTitle title="Tâches de la cellule" />
          {o.tasks.length === 0 ? <Empty>Aucune tâche.</Empty> : <div className="activity-list">{o.tasks.map((k) => (
            <div className="activity-item" key={k.id}><div className="activity-copy"><b>{k.title}</b><p>Priorité {PRIORITY_FR[k.priority]} · échéance {fmtDate(k.deadline)}</p></div><Status>{STATUS_FR[k.effective_status]}</Status></div>))}</div>}</section>
      </div>
      {o.reports.length > 0 && <section className="panel"><SectionTitle title="Derniers rapports de tâches" />
        {o.reports.map((r) => <div className="tl-item" key={r.id}><div className="tl-body"><b>{r.title}</b><p>{r.completion_report}</p><small>{fmtDateTime(r.updated_at)}</small></div></div>)}</section>}
    </Shell>
  );
}
