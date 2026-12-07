"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { Shell } from "@/components/shell";
import { EvaluationForm } from "@/components/evaluation-form";
import { EditAccount } from "@/components/account-forms";
import { ErrorBox, Empty, Loading, Modal, ReasonDialog, Score, SectionTitle, Status, Trend, useToast } from "@/components/ui";
import { ScoreLine } from "@/components/charts";
import { api } from "@/lib/api";
import type { Cell, History, Role, User } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { canEvaluate, canObserve, fmtDate, fmtDateTime, isPresident } from "@/lib/roles";

type Obs = { id: string; author_name: string; author_role: string; body: string; created_at: string };
type Dec = { id: string; decision_type: string; reason: string; created_at: string };

export default function MemberDetail() {
  const { id } = useParams<{ id: string }>(); const { user: me } = useAuth(); const toast = useToast();
  const [u, setU] = useState<User | null>(null); const [h, setH] = useState<History | null>(null); const [obs, setObs] = useState<Obs[]>([]); const [decs, setDecs] = useState<Dec[]>([]);
  const [cells, setCells] = useState<Cell[]>([]); const [roles, setRoles] = useState<Role[]>([]); const [err, setErr] = useState("");
  const [modal, setModal] = useState<"" | "eval" | "obs" | "decision" | "edit" | "role" | "status">("");
  const [text, setText] = useState(""); const [dtype, setDtype] = useState("Avertissement"); const [role, setRole] = useState(""); const [rcell, setRcell] = useState("");

  const load = useCallback(async () => {
    try {
      const user = await api.user(id); setU(user);
      setH(await api.history(id));
      api.observations(id).then(setObs).catch(() => setObs([]));
      if (isPresident(me)) api.decisions(id).then(setDecs).catch(() => setDecs([]));
    } catch (e) { setErr(e instanceof Error ? e.message : "Chargement impossible."); }
  }, [id, me]);
  useEffect(() => { if (me) { void load(); api.cells().then(setCells).catch(() => {}); if (isPresident(me)) api.roles().then(setRoles).catch(() => {}); } }, [me, load]);

  const done = (msg: string) => { setModal(""); setText(""); toast(msg); void load(); };
  if (err) return <Shell title="Membre" subtitle=""><ErrorBox>{err}</ErrorBox><Link href="/" className="text-action">← Retour</Link></Shell>;
  if (!u || !h) return <Shell title="Membre" subtitle="Chargement..."><Loading /></Shell>;
  const back = u.is_bureau ? "/bureau" : "/members";
  const full = { ...u, current_score: h.current_score };
  return (
    <Shell title={u.full_name} subtitle={`${u.role_label}${u.cell ? " · " + u.cell.name : ""}`}>
      <Link href={back} className="text-action" style={{ marginBottom: 14, display: "inline-flex" }}><ArrowLeft size={14} /> Retour</Link>
      <div className="grid-2">
        <section className="panel">
          <SectionTitle title="Informations" />
          <dl className="kv"><dt>E-mail</dt><dd>{u.email}</dd><dt>Rôle</dt><dd>{u.role_label}</dd><dt>Cellule</dt><dd>{u.cell?.name ?? "—"}</dd>
            <dt>Statut</dt><dd><Status>{u.status === "active" ? "Actif" : "Inactif"}</Status></dd><dt>Créé le</dt><dd>{fmtDate(u.created_at)}</dd><dt>Dernière connexion</dt><dd>{fmtDateTime(u.last_login_at)}</dd></dl>
          <div className="row-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
            {canEvaluate(me, u) && u.status === "active" && <button className="primary-btn" onClick={() => setModal("eval")}><Star size={15} /> Évaluer</button>}
            {canObserve(me, u) && !isPresident(me) && <button className="outline-btn" onClick={() => setModal("obs")}>Ajouter une observation</button>}
            {isPresident(me) && <button className="outline-btn" onClick={() => setModal("decision")}>Décision administrative</button>}
            {me && me.id !== u.id && (isPresident(me) || !u.is_bureau) && <button className="outline-btn" onClick={() => setModal("edit")}>Modifier</button>}
            {isPresident(me) && u.role_code !== "president" && <button className="outline-btn" onClick={() => { setRole(u.role_code); setRcell(String(u.cell?.id ?? "")); setModal("role"); }}>Changer le rôle</button>}
            {me && me.id !== u.id && u.role_code !== "president" && (isPresident(me) || !u.is_bureau) && <button className="outline-btn" onClick={() => setModal("status")}>{u.status === "active" ? "Désactiver" : "Réactiver"}</button>}
          </div>
        </section>
        <section className="panel">
          <SectionTitle title="Performance" />
          <div className="range-line"><div><div className="score-big">{Number(h.current_score).toFixed(1)}<small style={{ fontSize: 14 }}>/10</small></div>
            <small className="muted-text">{h.previous_score !== null ? `Note précédente : ${Number(h.previous_score).toFixed(1)}` : "Note initiale (aucune évaluation)"}</small></div>
            <div><Trend t={h.trend} /> <small className="muted-text">Tendance : {h.trend === "up" ? "positive" : h.trend === "down" ? "négative" : "stable"} · {h.count} évaluation(s)</small></div></div>
          <ScoreLine data={h.series.map((p) => ({ label: fmtDate(p.at), score: Number(p.score) }))} height={180} />
        </section>
      </div>
      <div className="grid-2">
        <section className="panel"><SectionTitle title="Historique des évaluations" />
          {h.items.length === 0 ? <Empty>Aucune évaluation : la note reste à 5/10.</Empty> : <div className="timeline">{h.items.map((e) => (
            <div className="tl-item" key={e.id}><div className="tl-score"><Trend t={e.trend} /> {Number(e.previous_score).toFixed(1)} → {Number(e.new_score).toFixed(1)}</div>
              <div className="tl-body"><b>{e.evaluator_name}</b>{e.category && <span className="chip" style={{ marginLeft: 8 }}>{e.category}</span>}<p>{e.comment}</p><small>{fmtDateTime(e.created_at)}</small></div></div>))}</div>}
        </section>
        <div>
          {(obs.length > 0 || canObserve(me, u)) && <section className="panel" style={{ marginBottom: 17 }}><SectionTitle title="Observations des responsables de cellule" />
            {obs.length === 0 ? <Empty>Aucune observation.</Empty> : obs.map((o) => <div className="tl-item" key={o.id}><div className="tl-body"><b>{o.author_name}</b><p>{o.body}</p><small>{fmtDateTime(o.created_at)}</small></div></div>)}</section>}
          {isPresident(me) && <section className="panel"><SectionTitle title="Décisions administratives" />
            {decs.length === 0 ? <Empty>Aucune décision.</Empty> : decs.map((d) => <div className="tl-item" key={d.id}><div className="tl-body"><b>{d.decision_type}</b><p>{d.reason}</p><small>{fmtDateTime(d.created_at)}</small></div></div>)}</section>}
        </div>
      </div>

      {modal === "eval" && <EvaluationForm member={full} onClose={() => setModal("")} onDone={() => done("Évaluation enregistrée.")} />}
      {modal === "edit" && <EditAccount user={u} cells={cells} onClose={() => setModal("")} onDone={() => done("Compte mis à jour.")} />}
      {modal === "status" && <ReasonDialog danger={u.status === "active"} title={`${u.status === "active" ? "Désactiver" : "Réactiver"} ${u.full_name}`} onClose={() => setModal("")}
        onConfirm={async (r) => { await (u.status === "active" ? api.deactivateUser(u.id, r) : api.activateUser(u.id, r)); done("Statut mis à jour."); }} />}
      {modal === "role" && <ReasonDialog title={`Changer le rôle de ${u.full_name}`} confirmLabel="Appliquer" onClose={() => setModal("")}
        intro="Seul le Président peut modifier la structure du Bureau. Le changement est notifié à la personne et audité."
        onConfirm={async (r) => { await api.changeRole(u.id, role, role === "member" ? Number(rcell) : null, r); done("Rôle modifié."); }}>
        <label>Nouveau rôle</label>
        <select className="form-input" value={role} onChange={(e) => setRole(e.target.value)}>{roles.filter((r) => r.code !== "president").map((r) => <option key={r.code} value={r.code}>{r.label_fr}</option>)}</select>
        {role === "member" && <><label>Cellule</label><select className="form-input" required value={rcell} onChange={(e) => setRcell(e.target.value)}><option value="">Choisir…</option>{cells.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></>}
      </ReasonDialog>}
      {modal === "obs" && <Modal title="Nouvelle observation" onClose={() => setModal("")}><form onSubmit={async (e) => { e.preventDefault(); try { await api.addObservation(u.id, text); done("Observation enregistrée."); } catch (x) { setErr(x instanceof Error ? x.message : "Erreur"); setModal(""); } }}>
        <p className="form-hint">Votre observation est transmise au Président et au Responsable RH. Elle ne modifie pas la note.</p>
        <textarea className="form-input form-area" required minLength={3} rows={4} value={text} onChange={(e) => setText(e.target.value)} /><div className="modal-actions"><button className="primary-btn">Enregistrer</button></div></form></Modal>}
      {modal === "decision" && <Modal title="Décision administrative" onClose={() => setModal("")}><form onSubmit={async (e) => { e.preventDefault(); try { await api.addDecision(u.id, dtype, text); done("Décision enregistrée."); } catch (x) { setErr(x instanceof Error ? x.message : "Erreur"); setModal(""); } }}>
        <label>Type</label><select className="form-input" value={dtype} onChange={(e) => setDtype(e.target.value)}>{["Avertissement", "Félicitations", "Mise à l'essai", "Suspension", "Autre"].map((t) => <option key={t}>{t}</option>)}</select>
        <label>Motif</label><textarea className="form-input form-area" required minLength={3} rows={4} value={text} onChange={(e) => setText(e.target.value)} /><p className="form-hint">Aucune dismissal automatique : une décision est toujours prise et motivée par le Président.</p>
        <div className="modal-actions"><button className="primary-btn">Enregistrer</button></div></form></Modal>}
    </Shell>
  );
}
