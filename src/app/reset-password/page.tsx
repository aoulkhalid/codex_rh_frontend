"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { ErrorBox } from "@/components/ui";

function Form() {
  const token = useSearchParams().get("token") || "";
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [err, setErr] = useState(""); const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (pw !== pw2) return setErr("Les mots de passe ne correspondent pas.");
    try { await api.resetPassword(token, pw); setDone(true); } catch (x) { setErr(x instanceof Error ? x.message : "Erreur."); }
  }
  if (done) return <p className="form-hint">Mot de passe modifié. <Link href="/login" className="text-action">Se connecter</Link></p>;
  return (
    <form onSubmit={submit}>
      <label>Nouveau mot de passe (10 caractères min.)</label><div className="input-wrap"><input type="password" required minLength={10} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></div>
      <label>Confirmation</label><div className="input-wrap"><input type="password" required value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></div>
      <ErrorBox>{err}</ErrorBox>
      <button className="primary-btn login-submit" style={{ marginTop: 16 }} disabled={!token}>Enregistrer</button>
      {!token && <p className="form-error">Lien invalide : jeton manquant.</p>}
    </form>
  );
}
export default function ResetPassword() {
  return (
    <main className="login-page"><section className="login-card">
      <div className="login-heading"><div className="eyebrow">SÉCURITÉ DU COMPTE</div><h1>Nouveau mot de passe</h1></div>
      <Suspense fallback={null}><Form /></Suspense>
    </section></main>
  );
}
