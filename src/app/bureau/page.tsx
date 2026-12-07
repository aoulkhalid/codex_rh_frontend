"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Shell } from "@/components/shell";
import { AddAccount } from "@/components/account-forms";
import { Avatar, ErrorBox, Loading, ReasonDialog, Score, Status, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import type { Cell, Role, User } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { BUREAU_POSITIONS, fmtDate, isPresident } from "@/lib/roles";

export default function Bureau() {
  const { user } = useAuth(); const toast = useToast();
  const [rows, setRows] = useState<User[] | null>(null); const [cells, setCells] = useState<Cell[]>([]); const [roles, setRoles] = useState<Role[]>([]);
  const [adding, setAdding] = useState(false); const [off, setOff] = useState<User | null>(null); const [err, setErr] = useState("");
  const load = useCallback(() => api.users({ group: "bureau", page_size: 100 }).then((r) => setRows(r.items)).catch((e) => setErr(e.message)), []);
  useEffect(() => { if (isPresident(user)) { void load(); api.cells().then(setCells); api.roles().then(setRoles); } }, [user, load]);

  if (user && !isPresident(user)) return <Shell title="Bureau" subtitle="Accès restreint"><p className="form-error">Seul le Président peut gérer le Bureau.</p></Shell>;
  const holder = (code: string) => rows?.find((r) => r.role_code === code && r.status === "active");
  const former = rows?.filter((r) => r.status === "inactive") ?? [];
  return (
    <Shell title="Gestion du Bureau" subtitle="Structure du Bureau : un titulaire actif par poste.">
      <div className="page-heading"><div><h2>Membres du Bureau</h2><p>Seul le Président peut ajouter, modifier ou retirer un membre du Bureau. Chaque action est auditée.</p></div>
        <button className="primary-btn" onClick={() => setAdding(true)}><Plus size={17} /> Créer un compte Bureau</button></div>
      <ErrorBox>{err}</ErrorBox>
      {!rows && !err ? <Loading /> : <div className="bureau-grid">
        {BUREAU_POSITIONS.map((p) => { const u = holder(p.code); return u ? (
          <div className="panel bureau-card" key={p.code}><h3>{p.label}</h3>
            <div className="member-cell"><Avatar name={u.full_name} /><div><Link className="link-cell" href={`/members/${u.id}`}>{u.full_name}</Link><small>{u.email}</small></div></div>
            <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}><Score v={u.current_score} /><Status>Actif</Status></div>
            <small className="muted-text">Dernière connexion : {fmtDate(u.last_login_at)}</small>
            {u.role_code !== "president" && <div style={{ marginTop: 12 }}><Link className="text-action" href={`/members/${u.id}`}>Gérer</Link> <button className="text-action" onClick={() => setOff(u)}>Retirer du Bureau</button></div>}
          </div>) : (
          <div className="panel bureau-card vacant" key={p.code}><h3>{p.label}</h3><p className="muted-text">Poste vacant.</p></div>); })}
      </div>}
      {former.length > 0 && <section className="panel" style={{ marginTop: 17 }}><h3 style={{ marginTop: 0, fontSize: 13 }}>Anciens titulaires (comptes désactivés)</h3>
        <div className="table-wrap"><table><tbody>{former.map((u) => <tr key={u.id}><td><Link className="link-cell" href={`/members/${u.id}`}>{u.full_name}</Link></td><td>{u.role_label}</td><td><Status>Inactif</Status></td></tr>)}</tbody></table></div></section>}
      {adding && <AddAccount cells={cells} roles={roles} bureauMode onClose={() => setAdding(false)} onDone={() => { setAdding(false); toast("Compte du Bureau créé."); void load(); }} />}
      {off && <ReasonDialog danger title={`Retirer ${off.full_name} du Bureau`} intro="Le compte est désactivé (jamais supprimé) : ses évaluations et l'historique restent consultables." confirmLabel="Retirer"
        onClose={() => setOff(null)} onConfirm={async (r) => { await api.deactivateUser(off.id, r); toast("Compte désactivé."); void load(); }} />}
    </Shell>
  );
}
