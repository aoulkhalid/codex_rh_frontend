"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Shell } from "@/components/shell";
import { EvaluationForm } from "@/components/evaluation-form";
import { Empty, ErrorBox, Loading, Modal, Pager, SectionTitle, Trend, useToast } from "@/components/ui";
import { ScoreLine } from "@/components/charts";
import { api } from "@/lib/api";
import type { Evaluation, History, Page, User } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { fmtDate, fmtDateTime, isAdmin, isPresident } from "@/lib/roles";

function MyHistory({ id }: { id: string }) {
  const [h, setH] = useState<History | null>(null); const [err, setErr] = useState("");
  useEffect(() => { api.history(id).then(setH).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <ErrorBox>{err}</ErrorBox>;
  if (!h) return <Loading />;
  return <>
    <div className="grid-2">
      <section className="panel"><SectionTitle title="Ma note" /><div className="score-big">{Number(h.current_score).toFixed(1)}<small style={{ fontSize: 14 }}>/10</small></div>
        <small className="muted-text">{h.previous_score !== null ? `Précédente : ${Number(h.previous_score).toFixed(1)} · ` : ""}{h.count} évaluation(s) · tendance <Trend t={h.trend} /></small></section>
      <section className="panel"><SectionTitle title="Évolution" /><ScoreLine data={h.series.map((p) => ({ label: fmtDate(p.at), score: Number(p.score) }))} height={170} /></section>
    </div>
    <section className="panel"><SectionTitle title="Historique et commentaires" />
      {h.items.length === 0 ? <Empty>Vous n'avez pas encore été évalué(e).</Empty> : <div className="timeline">{h.items.map((e) => (
        <div className="tl-item" key={e.id}><div className="tl-score"><Trend t={e.trend} /> {Number(e.previous_score).toFixed(1)} → {Number(e.new_score).toFixed(1)}</div>
          <div className="tl-body"><b>{e.evaluator_name}</b>{e.category && <span className="chip" style={{ marginLeft: 8 }}>{e.category}</span>}<p>{e.comment}</p><small>{fmtDateTime(e.created_at)}</small></div></div>))}</div>}
    </section></>;
}

export default function Evaluations() {
  const { user } = useAuth(); const toast = useToast();
  const [data, setData] = useState<Page<Evaluation> | null>(null); const [page, setPage] = useState(1); const [err, setErr] = useState("");
  const [picking, setPicking] = useState(false); const [people, setPeople] = useState<User[]>([]); const [target, setTarget] = useState<User | null>(null); const [pq, setPq] = useState("");
  const load = useCallback(() => api.evaluations({ page, page_size: 20 }).then(setData).catch((e) => setErr(e.message)), [page]);
  useEffect(() => { if (isAdmin(user)) void load(); }, [user, load]);
  useEffect(() => {
    if (!picking) return;
    const t = setTimeout(() => api.users({ group: isPresident(user) ? "all" : "member", status: "active", q: pq, page_size: 12 }).then((r) => setPeople(r.items.filter((p) => p.id !== user?.id))).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [picking, pq, user]);

  if (!user) return <Shell title="Évaluations" subtitle=""><Loading /></Shell>;
  if (!isAdmin(user)) return <Shell title="Mes évaluations" subtitle="Votre note, son évolution et les commentaires reçus."><MyHistory id={user.id} /></Shell>;
  return (
    <Shell title="Évaluations" subtitle="Chaque évaluation est un enregistrement permanent, jamais modifié.">
      <div className="page-heading"><div><h2>Dernières évaluations</h2><p>{isPresident(user) ? "Membres et Bureau." : "Membres ordinaires."}</p></div>
        <button className="primary-btn" onClick={() => setPicking(true)}><Plus size={17} /> Nouvelle évaluation</button></div>
      <ErrorBox>{err}</ErrorBox>
      <div className="panel">
        {!data && !err ? <Loading /> : <div className="table-wrap"><table><thead><tr><th>DATE</th><th>MEMBRE</th><th>NOTE</th><th>ÉVALUATEUR</th><th>CATÉGORIE</th><th>COMMENTAIRE</th></tr></thead><tbody>
          {data?.items.map((e) => (<tr key={e.id}><td>{fmtDateTime(e.created_at)}</td><td><Link className="link-cell" href={`/members/${e.member_id}`}>{e.member_name}</Link></td>
            <td><Trend t={e.trend} /> {Number(e.previous_score).toFixed(1)} → <b>{Number(e.new_score).toFixed(1)}</b></td><td>{e.evaluator_name}</td><td>{e.category ?? "—"}</td>
            <td style={{ whiteSpace: "normal", minWidth: 240 }}>{e.comment}</td></tr>))}</tbody></table>{data && data.items.length === 0 && <Empty>Aucune évaluation pour le moment.</Empty>}</div>}
        {data && <Pager page={page} pageSize={data.page_size} total={data.total} onPage={setPage} />}
      </div>
      {picking && !target && <Modal title="Choisir la personne à évaluer" onClose={() => setPicking(false)}>
        <input className="form-input" autoFocus placeholder="Rechercher par nom ou e-mail..." value={pq} onChange={(e) => setPq(e.target.value)} />
        <div className="activity-list" style={{ marginTop: 12 }}>{people.map((p) => (
          <button key={p.id} className="notif-item" style={{ border: "1px solid var(--line)", borderRadius: 8, marginBottom: 6 }} onClick={() => setTarget(p)}><b>{p.full_name}</b><span>{p.role_label}{p.cell ? " · " + p.cell.name : ""} · note {p.current_score ?? "—"}</span></button>))}
          {people.length === 0 && <Empty>Aucun résultat.</Empty>}</div></Modal>}
      {target && <EvaluationForm member={target} onClose={() => { setTarget(null); setPicking(false); }} onDone={() => { setTarget(null); setPicking(false); toast("Évaluation enregistrée."); void load(); }} />}
    </Shell>
  );
}
