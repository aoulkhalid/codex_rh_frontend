import type { User } from "./types";
export const isPresident = (u?: User | null) => u?.role_code === "president";
export const isRH = (u?: User | null) => u?.role_code === "rh_manager";
export const isAdmin = (u?: User | null) => isPresident(u) || isRH(u);
export const isCellResponsible = (u?: User | null) => !!u && ["coding_responsible", "comm_event_responsible", "media_responsible"].includes(u.role_code);
/** Mirrors backend rbac.can_evaluate (the server stays the real authority). */
export const canEvaluate = (actor: User | null | undefined, target: User) =>
  !!actor && actor.id !== target.id && (isPresident(actor) || (isRH(actor) && !target.is_bureau));
export const canObserve = (actor: User | null | undefined, target: User) =>
  !!actor && actor.id !== target.id && (isPresident(actor) || (isCellResponsible(actor) && !target.is_bureau && actor.cell?.id === target.cell?.id));
export const canCreateTask = (u?: User | null) => isAdmin(u) || isCellResponsible(u);
export const BUREAU_POSITIONS = [
  { code: "president", label: "Président" }, { code: "vice_president", label: "Vice-Président" },
  { code: "rh_manager", label: "Responsable RH" }, { code: "treasurer", label: "Trésorier" },
  { code: "supervisor", label: "Superviseur" }, { code: "coding_responsible", label: "Responsable Cellule Coding" },
  { code: "comm_event_responsible", label: "Responsable Cellule Communication & Événement" }, { code: "media_responsible", label: "Responsable Cellule Média" },
];
export const num = (v: string | number | null | undefined) => (v === null || v === undefined ? null : Number(v));
export const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("fr-FR") : "—");
export const fmtDateTime = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("fr-FR") : "—");
export const initials = (name: string) => name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
export const STATUS_FR: Record<string, string> = { pending: "À faire", in_progress: "En cours", completed: "Terminée", cancelled: "Annulée", overdue: "En retard" };
export const PRIORITY_FR: Record<string, string> = { low: "Basse", medium: "Moyenne", high: "Haute", urgent: "Urgente" };
