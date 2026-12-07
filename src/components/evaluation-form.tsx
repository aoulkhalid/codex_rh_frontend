"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { ErrorBox, Modal } from "./ui";
import { num } from "@/lib/roles";

export function EvaluationForm({ member, onClose, onDone }: { member: User; onClose: () => void; onDone: () => void }) {
  const current = num(member.current_score) ?? 5;
  const [score, setScore] = useState(current); const [comment, setComment] = useState(""); const [cat, setCat] = useState("");
  const [cats, setCats] = useState<{ id: number; label: string }[]>([]); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { api.categories().then(setCats).catch(() => {}); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await api.evaluate({ member_id: member.id, new_score: score, comment: comment.trim(), category_id: cat ? Number(cat) : null }); onDone(); }
    catch (x) { setErr(x instanceof Error ? x.message : "Évaluation impossible."); setBusy(false); }
  }
  return (
    <Modal title={`Évaluer ${member.full_name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="form-hint">Note actuelle : <b>{current.toFixed(1)}/10</b>. Chaque évaluation crée un nouvel enregistrement permanent ; l'historique n'est jamais modifié.</p>
        <label>Nouvelle note : <b>{score.toFixed(1)}/10</b> ({score > current ? "▲ hausse" : score < current ? "▼ baisse" : "inchangée"})</label>
        <div className="range-line"><input type="range" min={0} max={10} step={0.5} value={score} onChange={(e) => setScore(Number(e.target.value))} aria-label="Note" />
          <input className="form-input" style={{ width: 80 }} type="number" min={0} max={10} step={0.1} value={score} onChange={(e) => setScore(Math.min(10, Math.max(0, Number(e.target.value))))} /></div>
        <label>Catégorie (optionnel)</label>
        <select className="form-input" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">— Aucune —</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
        <label>Commentaire (obligatoire)</label>
        <textarea className="form-input form-area" required rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Justifiez la note : observations, faits précis, axes d'amélioration..." />
        <ErrorBox>{err}</ErrorBox>
        <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Annuler</button>
          <button className="primary-btn" disabled={busy || !comment.trim()}>{busy ? "Enregistrement..." : "Enregistrer l'évaluation"}</button></div>
      </form>
    </Modal>
  );
}
