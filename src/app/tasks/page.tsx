"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Shell } from "@/components/shell";
import { Empty, ErrorBox, Loading, Modal, Pager, Status, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import type { Cell, Page, Task, User } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { canCreateTask, fmtDate, fmtDateTime, isAdmin, isCellResponsible, PRIORITY_FR, STATUS_FR } from "@/lib/roles";

function TaskForm({ cells, onClose, onDone }: { cells: Cell[]; onClose: () => void; onDone: () => void }) {
  const { user } = useAuth();
  const own = isCellResponsible(user);
  const [f, setF] = useState({ title: "", description: "", priority: "medium", deadline: "", cell: own ? String(user?.cell?.id ?? "") : "" });
  const [people, setPeople] = useState<{ id: string; full_name: string }[]>([]); const [picked, setPicked] = useState<string[]>([]); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (own && user?.cell) api.cellOverview(user.cell.id).then((o) => setPeople(o.members.filter((m) => m.status === "active"))).catch(() => {});
    else if (isAdmin(user)) api.users({ group: user?.role_code === "president" ? "all" : "member", status: "active", page_size: 100 }).then((r) => setPeople(r.items)).catch(() => {});
  }, [own, user]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await api.createTask({ title: f.title, description: f.description, priority: f.priority, deadline: f.deadline ? new Date(f.deadline).toISOString() : null, cell_id: f.cell ? Number(f.cell) : null, assignee_ids: picked }); onDone(); }
    catch (x) { setErr(x instanceof Error ? x.message : "Création impossible."); setBusy(false); }
  }
  return (
    <Modal title="Nouvelle tâche" onClose={onClose} wide><form onSubmit={submit}>
      <label>Titre</label><input className="form-input" required minLength={2} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <label>Description</label><textarea className="form-input form-area" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      <div className="field-row"><div><label>Priorité</label><select className="form-input" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{Object.entries(PRIORITY_FR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div><label>Échéance</label><input className="form-input" type="datetime-local" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></div></div>
      <label>Cellule {own ? "(votre cellule)" : "(tous ses membres actifs seront assignés)"}</label>
      <select className="form-input" disabled={own} required={own} value={f.cell} onChange={(e) => setF({ ...f, cell: e.target.value })}><option value="">— Aucune (tâche individuelle) —</option>{cells.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <label>Assigner à des personnes précises</label>
      <select className="form-input" multiple size={5} value={picked} onChange={(e) => setPicked(Array.from(e.target.selectedOptions).map((o) => o.value))}>{people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
      <small className="muted-text">Ctrl/Cmd + clic pour en sélectionner plusieurs.</small>
      <ErrorBox>{err}</ErrorBox>
      <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Annuler</button><button className="primary-btn" disabled={busy}>{busy ? "Création..." : "Créer la tâche"}</button></div>
    </form></Modal>
  );
}

function TaskDetail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast(); const [t, setT] = useState<Task | null>(null); const [comment, setComment] = useState(""); const [report, setReport] = useState(""); const [err, setErr] = useState("");
  useEffect(() => { api.task(id).then((x) => { setT(x); setReport(x.completion_report ?? ""); }).catch((e) => setErr(e.message)); }, [id]);
  const run = async (fn: () => Promise<Task>, msg: string) => { setErr(""); try { setT(await fn()); toast(msg); onChanged(); } catch (x) { setErr(x instanceof Error ? x.message : "Action impossible."); } };
  return (
    <Modal title={t?.title ?? "Tâche"} onClose={onClose} wide>
      <ErrorBox>{err}</ErrorBox>{!t && !err && <Loading />}
      {t && <>
        <p className="form-hint">{t.description || "Aucune description."}</p>
        <dl className="kv"><dt>Statut</dt><dd><Status>{STATUS_FR[t.effective_status]}</Status></dd><dt>Priorité</dt><dd>{PRIORITY_FR[t.priority]}</dd><dt>Échéance</dt><dd>{fmtDateTime(t.deadline)}</dd>
          <dt>Cellule</dt><dd>{t.cell?.name ?? "—"}</dd><dt>Créée par</dt><dd>{t.creator_name}</dd><dt>Assignés</dt><dd>{t.assignees.map((a) => a.full_name).join(", ") || "—"}</dd></dl>
        <label>Rapport d'avancement / de fin</label>
        <textarea className="form-input form-area" rows={3} value={report} onChange={(e) => setReport(e.target.value)} placeholder="Résumé du travail réalisé..." />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0" }}>
          {(["pending", "in_progress", "completed", "cancelled"] as const).filter((s) => s !== t.status).map((s) => (
            <button key={s} className={s === "completed" ? "primary-btn" : "outline-btn"} onClick={() => run(() => api.taskStatus(t.id, s, report), `Statut : ${STATUS_FR[s]}`)}>{{ pending: "Remettre à faire", in_progress: "Démarrer", completed: "Terminer", cancelled: "Annuler" }[s]}</button>))}
        </div>
        <h3 style={{ fontSize: 13 }}>Commentaires</h3>
        {t.comments?.length ? t.comments.map((c) => <div className="tl-item" key={c.id}><div className="tl-body"><b>{c.author_name}</b><p>{c.body}</p><small>{fmtDateTime(c.created_at)}</small></div></div>) : <Empty>Aucun commentaire.</Empty>}
        <form onSubmit={(e) => { e.preventDefault(); const b = comment; setComment(""); void run(() => api.taskComment(t.id, b), "Commentaire ajouté."); }} className="range-line" style={{ marginTop: 10 }}>
          <input className="form-input" required value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ajouter un commentaire..." /><button className="primary-btn">Envoyer</button></form>
      </>}
    </Modal>
  );
}

export default function Tasks() {
  const { user } = useAuth(); const toast = useToast();
  const [data, setData] = useState<Page<Task> | null>(null); const [cells, setCells] = useState<Cell[]>([]); const [status, setStatus] = useState(""); const [cell, setCell] = useState(""); const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1); const [err, setErr] = useState(""); const [creating, setCreating] = useState(false); const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => api.tasks({ status, cell_id: cell, mine, page, page_size: 15 }).then(setData).catch((e) => setErr(e.message)), [status, cell, mine, page]);
  useEffect(() => { if (user) { void load(); } }, [user, load]);
  useEffect(() => { api.cells().then(setCells).catch(() => {}); }, []);
  const reset = (fn: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => { fn(e.target.value); setPage(1); };
  return (
    <Shell title="Tâches & activités" subtitle="Suivi des tâches selon votre rôle.">
      <div className="page-heading"><div><h2>Tâches</h2><p>Les tâches en retard sont détectées automatiquement à partir de l'échéance.</p></div>
        {canCreateTask(user) && <button className="primary-btn" onClick={() => setCreating(true)}><Plus size={17} /> Nouvelle tâche</button>}</div>
      <div className="panel">
        <div className="filters">
          <select className="filter-select" value={status} onChange={reset(setStatus)}><option value="">Tous les statuts</option>{Object.entries(STATUS_FR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="filter-select" value={cell} onChange={reset(setCell)}><option value="">Toutes les cellules</option>{cells.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}><input type="checkbox" checked={mine} onChange={(e) => { setMine(e.target.checked); setPage(1); }} /> Mes tâches</label>
        </div>
        <ErrorBox>{err}</ErrorBox>
        {!data && !err ? <Loading /> : <div className="table-wrap"><table><thead><tr><th>TÂCHE</th><th>CELLULE</th><th>PRIORITÉ</th><th>ÉCHÉANCE</th><th>ASSIGNÉS</th><th>STATUT</th></tr></thead><tbody>
          {data?.items.map((t) => (<tr key={t.id} className="row-link" onClick={() => setOpen(t.id)}><td><b>{t.title}</b></td><td>{t.cell?.name ?? "—"}</td><td>{PRIORITY_FR[t.priority]}</td><td>{fmtDate(t.deadline)}</td>
            <td>{t.assignees.length ? `${t.assignees.length} personne(s)` : "—"}</td><td><Status>{STATUS_FR[t.effective_status]}</Status></td></tr>))}</tbody></table>
          {data && data.items.length === 0 && <Empty>Aucune tâche.</Empty>}</div>}
        {data && <Pager page={page} pageSize={data.page_size} total={data.total} onPage={setPage} />}
      </div>
      {creating && <TaskForm cells={cells} onClose={() => setCreating(false)} onDone={() => { setCreating(false); toast("Tâche créée et assignée."); void load(); }} />}
      {open && <TaskDetail id={open} onClose={() => setOpen(null)} onChanged={() => void load()} />}
    </Shell>
  );
}
