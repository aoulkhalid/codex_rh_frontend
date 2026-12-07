"use client";
import { useState } from "react";
import { Shell } from "@/components/shell";
import { ErrorBox, SectionTitle, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { fmtDate } from "@/lib/roles";

export default function Settings() {
  const { user, refresh } = useAuth(); const toast = useToast();
  const [name, setName] = useState(user?.full_name ?? ""); const [cur, setCur] = useState(""); const [nw, setNw] = useState(""); const [nw2, setNw2] = useState(""); const [e1, setE1] = useState(""); const [e2, setE2] = useState("");
  async function saveName(e: React.FormEvent) { e.preventDefault(); setE1(""); try { await api.updateMe(name); await refresh(); toast("Profil mis à jour."); } catch (x) { setE1(x instanceof Error ? x.message : "Erreur"); } }
  async function savePw(e: React.FormEvent) {
    e.preventDefault(); setE2("");
    if (nw !== nw2) return setE2("Les mots de passe ne correspondent pas.");
    try { await api.changePassword(cur, nw); setCur(""); setNw(""); setNw2(""); toast("Mot de passe modifié. Vos autres sessions ont été fermées."); } catch (x) { setE2(x instanceof Error ? x.message : "Erreur"); }
  }
  return (
    <Shell title="Paramètres" subtitle="Votre profil et la sécurité de votre compte.">
      <div className="grid-2">
        <section className="panel profile-settings"><SectionTitle title="Mon profil" />
          <dl className="kv"><dt>E-mail</dt><dd>{user?.email}</dd><dt>Rôle</dt><dd>{user?.role_label}</dd><dt>Cellule</dt><dd>{user?.cell?.name ?? "—"}</dd><dt>Compte créé le</dt><dd>{fmtDate(user?.created_at)}</dd></dl>
          <form onSubmit={saveName}><label>Nom complet</label><input className="form-input" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
            <p className="form-hint">Votre rôle, votre cellule et votre e-mail ne peuvent être modifiés que par l'administration du club.</p><ErrorBox>{e1}</ErrorBox><button className="primary-btn">Enregistrer</button></form></section>
        <section className="panel profile-settings"><SectionTitle title="Changer le mot de passe" />
          <form onSubmit={savePw}><label>Mot de passe actuel</label><input className="form-input" type="password" required autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} />
            <label>Nouveau mot de passe (10 caractères min.)</label><input className="form-input" type="password" required minLength={10} autoComplete="new-password" value={nw} onChange={(e) => setNw(e.target.value)} />
            <label>Confirmation</label><input className="form-input" type="password" required autoComplete="new-password" value={nw2} onChange={(e) => setNw2(e.target.value)} /><ErrorBox>{e2}</ErrorBox><button className="primary-btn">Modifier</button></form></section>
      </div>
    </Shell>
  );
}
