"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Shell } from "@/components/shell";
import { Avatar, Empty, ErrorBox, Loading, Pager, ReasonDialog, Score, Status, useToast } from "@/components/ui";
import { AddAccount, EditAccount } from "@/components/account-forms";
import { api } from "@/lib/api";
import type { Cell, Page, Role, User } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { fmtDate, isAdmin } from "@/lib/roles";

export default function Members() {
  const { user } = useAuth(); const toast = useToast();
  const [data, setData] = useState<Page<User> | null>(null); const [cells, setCells] = useState<Cell[]>([]); const [roles, setRoles] = useState<Role[]>([]);
  const [q, setQ] = useState(""); const [cell, setCell] = useState(""); const [status, setStatus] = useState(""); const [score, setScore] = useState("");
  const [page, setPage] = useState(1); const [err, setErr] = useState("");
  const [adding, setAdding] = useState(false); const [edit, setEdit] = useState<User | null>(null); const [toggle, setToggle] = useState<User | null>(null);

  const load = useCallback(async () => {
    const [min, max] = score ? score.split("-") : ["", ""];
    try { setData(await api.users({ group: "member", q, cell_id: cell, status, min_score: min, max_score: max, page, page_size: 20 })); setErr(""); }
    catch (e) { setErr(e instanceof Error ? e.message : "Chargement impossible."); }
  }, [q, cell, status, score, page]);
  useEffect(() => { if (isAdmin(user)) { api.cells().then(setCells).catch(() => {}); api.roles().then(setRoles).catch(() => {}); } }, [user]);
  useEffect(() => { if (!isAdmin(user)) return; const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load, user]);

  if (user && !isAdmin(user)) return <Shell title="Membres" subtitle="Accès restreint"><p className="form-error">Cette page est réservée au Président et au Responsable RH.</p></Shell>;
  const reset = (fn: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { fn(e.target.value); setPage(1); };
  return (
    <Shell title="Gestion des membres" subtitle="Comptes des membres ordinaires, cellules et performances.">
      <div className="page-heading"><div><h2>Liste des membres</h2><p>Cliquez sur un membre pour consulter son historique d'évaluations.</p></div>
        <button className="primary-btn" onClick={() => setAdding(true)}><Plus size={17} /> Ajouter un membre</button></div>
      <div className="panel">
        <div className="filters">
          <div className="searchbox"><Search size={16} /><input value={q} onChange={reset(setQ)} placeholder="Rechercher par nom ou e-mail..." /></div>
          <select className="filter-select" value={cell} onChange={reset(setCell)}><option value="">Toutes les cellules</option>{cells.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select className="filter-select" value={status} onChange={reset(setStatus)}><option value="">Tous les statuts</option><option value="active">Actifs</option><option value="inactive">Inactifs</option></select>
          <select className="filter-select" value={score} onChange={reset(setScore)}><option value="">Toutes les notes</option><option value="0-3.9">Moins de 4</option><option value="4-6.9">4 à 7</option><option value="7-10">7 et plus</option></select>
        </div>
        <ErrorBox>{err}</ErrorBox>
        {!data && !err ? <Loading /> : (
          <div className="table-wrap"><table><thead><tr><th>MEMBRE</th><th>CELLULE</th><th>NOTE</th><th>STATUT</th><th>DERNIÈRE CONNEXION</th><th>ACTIONS</th></tr></thead><tbody>
            {data?.items.map((u) => (
              <tr key={u.id}>
                <td><div className="member-cell"><Avatar name={u.full_name} /><div><Link className="link-cell" href={`/members/${u.id}`}>{u.full_name}</Link><small>{u.email}</small></div></div></td>
                <td>{u.cell?.name ?? "—"}</td><td><Score v={u.current_score} /></td><td><Status>{u.status === "active" ? "Actif" : "Inactif"}</Status></td><td>{fmtDate(u.last_login_at)}</td>
                <td className="actions-cell"><button className="text-action" onClick={() => setEdit(u)}>Modifier</button><button className="text-action" onClick={() => setToggle(u)}>{u.status === "active" ? "Désactiver" : "Réactiver"}</button></td>
              </tr>))}
          </tbody></table>{data && data.items.length === 0 && <Empty>Aucun membre ne correspond à ces filtres.</Empty>}</div>)}
        {data && <Pager page={page} pageSize={data.page_size} total={data.total} onPage={setPage} />}
      </div>
      {adding && <AddAccount cells={cells} roles={roles} bureauMode={false} onClose={() => setAdding(false)} onDone={() => { setAdding(false); toast("Membre créé."); void load(); }} />}
      {edit && <EditAccount user={edit} cells={cells} onClose={() => setEdit(null)} onDone={() => { setEdit(null); toast("Membre mis à jour."); void load(); }} />}
      {toggle && <ReasonDialog danger={toggle.status === "active"} title={`${toggle.status === "active" ? "Désactiver" : "Réactiver"} ${toggle.full_name}`}
        intro={toggle.status === "active" ? "Le compte ne pourra plus se connecter. Ses évaluations et l'historique d'audit sont conservés." : undefined}
        onClose={() => setToggle(null)} onConfirm={async (reason) => { await (toggle.status === "active" ? api.deactivateUser(toggle.id, reason) : api.activateUser(toggle.id, reason)); toast("Statut mis à jour."); void load(); }} />}
    </Shell>
  );
}
