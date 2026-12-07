"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { Shell } from "@/components/shell";
import { Empty, ErrorBox, Loading, Pager } from "@/components/ui";
import { api } from "@/lib/api";
import type { AuditEntry, Page } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { fmtDateTime, isAdmin, isPresident } from "@/lib/roles";

const ACTIONS = ["auth.login", "auth.login_failed", "auth.logout", "auth.password_change", "auth.password_reset", "user.create", "user.update", "user.cell_change", "user.role_change", "user.deactivate", "user.activate",
  "evaluation.create", "observation.create", "decision.create", "task.create", "task.assign", "task.status_change", "task.update", "report.export", "authz.denied"];
const ROLES = [["president", "Président"], ["rh_manager", "Responsable RH"], ["vice_president", "Vice-Président"], ["treasurer", "Trésorier"], ["supervisor", "Superviseur"], ["coding_responsible", "Resp. Coding"], ["comm_event_responsible", "Resp. Communication"], ["media_responsible", "Resp. Média"], ["member", "Membre"]];

export default function Audit() {
  const { user } = useAuth();
  const [data, setData] = useState<Page<AuditEntry> | null>(null); const [err, setErr] = useState(""); const [page, setPage] = useState(1);
  const [f, setF] = useState({ action: "", actor_role: "", target_type: "", date_from: "", date_to: "" }); const [open, setOpen] = useState<string | null>(null);
  const [verify, setVerify] = useState<{ intact: boolean; first_broken_seq: number | null } | null>(null);
  const load = useCallback(() => {
    api.audit({ ...f, date_from: f.date_from ? new Date(f.date_from).toISOString() : undefined, date_to: f.date_to ? new Date(f.date_to + "T23:59:59").toISOString() : undefined, page, page_size: 30 })
      .then((r) => { setData(r); setErr(""); }).catch((e) => setErr(e.message));
  }, [f, page]);
  useEffect(() => { if (isAdmin(user)) void load(); }, [user, load]);
  useEffect(() => { if (isPresident(user)) api.verifyAudit().then(setVerify).catch(() => {}); }, [user]);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setF({ ...f, [k]: e.target.value }); setPage(1); };

  if (user && !isAdmin(user)) return <Shell title="Historique" subtitle="Accès restreint"><p className="form-error">L'historique est réservé au Président et au Responsable RH.</p></Shell>;
  return (
    <Shell title="Historique des actions" subtitle="Journal permanent, en lecture seule.">
      <div className="page-heading"><div><h2>Journal d'audit</h2><p>Aucun utilisateur — pas même le Président — ne peut modifier ou supprimer ces enregistrements.</p></div>
        {verify && <span className={`audit-state ${verify.intact ? "ok" : "bad"}`} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{verify.intact ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}{verify.intact ? "Chaîne d'intégrité valide" : `Anomalie détectée (n° ${verify.first_broken_seq})`}</span>}</div>
      <div className="panel">
        <div className="filters">
          <select className="filter-select" value={f.action} onChange={set("action")}><option value="">Toutes les actions</option>{ACTIONS.map((a) => <option key={a}>{a}</option>)}</select>
          <select className="filter-select" value={f.actor_role} onChange={set("actor_role")}><option value="">Tous les rôles</option>{ROLES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="filter-select" value={f.target_type} onChange={set("target_type")}><option value="">Toutes les cibles</option>{["user", "task", "report", "evaluation", "cell", "decision"].map((a) => <option key={a}>{a}</option>)}</select>
          <input className="form-input" type="date" style={{ width: 150 }} value={f.date_from} onChange={set("date_from")} aria-label="Du" />
          <input className="form-input" type="date" style={{ width: 150 }} value={f.date_to} onChange={set("date_to")} aria-label="Au" />
        </div>
        <ErrorBox>{err}</ErrorBox>
        {!data && !err ? <Loading /> : <div className="table-wrap"><table><thead><tr><th>N°</th><th>DATE</th><th>ACTION</th><th>ACTEUR</th><th>CIBLE</th><th>MOTIF</th><th></th></tr></thead><tbody>
          {data?.items.map((x) => (<Fragment key={x.id}>
            <tr className="row-link" onClick={() => setOpen(open === x.id ? null : x.id)}><td>{x.seq}</td><td>{fmtDateTime(x.created_at)}</td><td><b>{x.action}</b></td><td>{x.actor_role ?? "Anonyme / Système"}</td><td>{x.target_type ?? "—"}</td>
              <td style={{ whiteSpace: "normal", maxWidth: 260 }}>{x.reason ? x.reason.slice(0, 90) : "—"}</td><td className="text-action">{open === x.id ? "Masquer" : "Détails"}</td></tr>
            {open === x.id && <tr><td colSpan={7} style={{ whiteSpace: "normal" }}>
              <div className="grid-2" style={{ marginBottom: 0 }}><div><b>Anciennes valeurs</b><pre className="json-box">{JSON.stringify(x.old_values, null, 2) ?? "—"}</pre></div><div><b>Nouvelles valeurs</b><pre className="json-box">{JSON.stringify(x.new_values, null, 2) ?? "—"}</pre></div></div>
              <small className="hash">Acteur : {x.actor_id ?? "—"} · Cible : {x.target_id ?? "—"} · IP : {x.ip_address ?? "—"} · Requête : {x.request_id ?? "—"}<br />Empreinte : {x.row_hash}</small></td></tr>}
          </Fragment>))}</tbody></table>{data && data.items.length === 0 && <Empty>Aucune action ne correspond à ces filtres.</Empty>}</div>}
        {data && <Pager page={page} pageSize={data.page_size} total={data.total} onPage={setPage} />}
      </div>
    </Shell>
  );
}
