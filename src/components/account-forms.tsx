"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import type { Cell, Role, User } from "@/lib/types";
import { ErrorBox, Modal } from "./ui";

export function AddAccount({ cells, roles, bureauMode, onClose, onDone }: { cells: Cell[]; roles: Role[]; bureauMode: boolean; onClose: () => void; onDone: () => void }) {
  const choices = bureauMode ? roles.filter((r) => r.is_bureau && r.code !== "president") : roles.filter((r) => r.code === "member");
  const [f, setF] = useState({ name: "", email: "", password: "", role: choices[0]?.code ?? "member", cell: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await api.createUser({ full_name: f.name, email: f.email, password: f.password, role_code: f.role, cell_id: f.role === "member" ? Number(f.cell) : null }); onDone(); }
    catch (x) { setErr(x instanceof Error ? x.message : "Création impossible."); setBusy(false); }
  }
  return (
    <Modal title={bureauMode ? "Créer un compte du Bureau" : "Ajouter un membre"} onClose={onClose}>
      <form onSubmit={submit}>
        <label>Nom complet</label><input className="form-input" required minLength={2} value={f.name} onChange={set("name")} />
        <label>Adresse e-mail</label><input className="form-input" type="email" required value={f.email} onChange={set("email")} />
        <label>Mot de passe initial (10 caractères min.)</label><input className="form-input" type="password" required minLength={10} autoComplete="new-password" value={f.password} onChange={set("password")} />
        {bureauMode && <><label>Poste</label><select className="form-input" value={f.role} onChange={set("role")}>{choices.map((r) => <option key={r.code} value={r.code}>{r.label_fr}</option>)}</select></>}
        {f.role === "member" && <><label>Cellule</label><select className="form-input" required value={f.cell} onChange={set("cell")}><option value="">Choisir une cellule</option>{cells.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></>}
        <ErrorBox>{err}</ErrorBox>
        <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Annuler</button><button className="primary-btn" disabled={busy}>{busy ? "Création..." : "Créer le compte"}</button></div>
        <p className="form-hint">La personne devra changer son mot de passe à la première connexion. Une notification de bienvenue lui est envoyée.</p>
      </form>
    </Modal>
  );
}

export function EditAccount({ user, cells, onClose, onDone }: { user: User; cells: Cell[]; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ name: user.full_name, email: user.email, cell: String(user.cell?.id ?? "") }); const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try { await api.updateUser(user.id, { full_name: f.name, email: f.email, ...(!user.is_bureau && f.cell ? { cell_id: Number(f.cell) } : {}) }); onDone(); }
    catch (x) { setErr(x instanceof Error ? x.message : "Mise à jour impossible."); }
  }
  return (
    <Modal title={`Modifier ${user.full_name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <label>Nom complet</label><input className="form-input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <label>Adresse e-mail</label><input className="form-input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        {!user.is_bureau && <><label>Cellule</label><select className="form-input" value={f.cell} onChange={(e) => setF({ ...f, cell: e.target.value })}>{cells.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></>}
        <ErrorBox>{err}</ErrorBox>
        <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Annuler</button><button className="primary-btn">Enregistrer</button></div>
      </form>
    </Modal>
  );
}
