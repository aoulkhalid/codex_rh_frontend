"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Code2, Megaphone, Camera, Users, type LucideIcon } from "lucide-react";
import { Shell } from "@/components/shell";
import { Loading } from "@/components/ui";
import { api } from "@/lib/api";
import type { CellOverview } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { isAdmin } from "@/lib/roles";

const ICON: Record<string, LucideIcon> = { coding: Code2, communication_event: Megaphone, media: Camera };
const TONE: Record<string, string> = { coding: "purple", communication_event: "gold", media: "blue" };

export default function Cells() {
  const { user } = useAuth();
  const [items, setItems] = useState<CellOverview[] | null>(null);
  useEffect(() => {
    if (!user) return;
    // Only ask for cells this role may see (the server audits every denied attempt, so never probe).
    const seesAll = isAdmin(user) || ["vice_president", "supervisor"].includes(user.role_code);
    api.cells().then((cs) => {
      const ids = seesAll ? cs.map((c) => c.id) : user.cell ? [user.cell.id] : [];
      return Promise.all(ids.map((id) => api.cellOverview(id).catch(() => null)));
    }).then((r) => setItems(r.filter(Boolean) as CellOverview[]));
  }, [user]);
  return (
    <Shell title="Cellules" subtitle="Coding, Communication & Événement, Média.">
      {!items ? <Loading /> : <div className="cells-grid">{items.map((o) => { const Icon = ICON[o.cell.code] ?? Users; return (
        <Link key={o.cell.id} href={`/cells/${o.cell.id}`} className="panel cell-card" style={{ textDecoration: "none", color: "inherit" }}>
          <div className={`large-cell-icon ${TONE[o.cell.code]}`}><Icon size={22} /></div><h3>{o.cell.name}</h3><p>{o.cell.description}</p>
          <div className="cell-card-foot"><span><Users size={14} /> {o.stats.members} membres ({o.stats.active} actifs)</span><small>{o.responsible ? `Resp. : ${o.responsible.full_name}` : "Sans responsable"}</small></div></Link>); })}</div>}
      {items && items.length === 0 && <p className="state-message">Vous n'avez accès à aucune cellule.</p>}
    </Shell>
  );
}
