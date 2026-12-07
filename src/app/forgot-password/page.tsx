"use client";
import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { ErrorBox } from "@/components/ui";

export default function ForgotPassword() {
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await api.forgotPassword(email); setSent(true); } catch (x) { setErr(x instanceof Error ? x.message : "Erreur."); } finally { setBusy(false); }
  }
  return (
    <main className="login-page"><section className="login-card">
      <div className="login-heading"><div className="eyebrow">MOT DE PASSE OUBLIÉ</div><h1>Réinitialisation</h1><p>Saisissez votre e-mail : si un compte correspond, un lien de réinitialisation vous sera envoyé.</p></div>
      {sent ? <p className="form-hint">Demande enregistrée. Si le compte existe, vous recevrez un lien valable 30 minutes. Contactez le Responsable RH si rien n'arrive.</p> : (
        <form onSubmit={submit}>
          <label>Adresse e-mail</label><div className="input-wrap"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></div>
          <ErrorBox>{err}</ErrorBox>
          <button className="primary-btn login-submit" style={{ marginTop: 16 }} disabled={busy}>{busy ? "Envoi..." : "Envoyer le lien"}</button>
        </form>)}
      <div className="login-foot"><Link href="/login" className="text-action">← Retour à la connexion</Link></div>
    </section></main>
  );
}
