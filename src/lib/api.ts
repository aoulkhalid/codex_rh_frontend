import type { AuditEntry, CellOverview, Cell, Dashboard, Evaluation, History, Notif, Page, Role, SessionPayload, Stats, Task, User } from "./types";

// Same-origin by default (proxied by next.config.mjs). Override only if you really host the API elsewhere.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
let csrfToken = "";
export function setCsrfToken(value: string) { csrfToken = value; }

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}

async function raw(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers || {});
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && csrfToken) headers.set("X-CSRF-Token", csrfToken);
  const response = await fetch(`${API_URL}${path}`, { ...init, headers, credentials: "include", cache: "no-store" });
  if (!response.ok) {
    const payload = await response.clone().json().catch(() => ({}));
    const first = Array.isArray(payload.errors) ? payload.errors[0] : null;
    const message = first ? `${first.field ? first.field + " : " : ""}${first.message}` : typeof payload.detail === "string" ? payload.detail : `Erreur HTTP ${response.status}`;
    if (response.status === 401 && payload.code === "not_authenticated" && typeof window !== "undefined") window.dispatchEvent(new Event("auth-expired"));
    throw new ApiError(message, response.status, payload.code);
  }
  return response;
}
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await raw(path, init);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
const post = <T,>(path: string, body?: unknown, method = "POST") => request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
const qs = (o: Record<string, string | number | boolean | undefined | null>) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const api = {
  // auth
  login: (email: string, password: string) => post<SessionPayload>("/auth/login", { email, password }),
  me: () => request<SessionPayload>("/auth/me"),
  logout: () => post<void>("/auth/logout"),
  changePassword: (current_password: string, new_password: string) => post<void>("/auth/change-password", { current_password, new_password }),
  forgotPassword: (email: string) => post<{ detail: string }>("/auth/forgot-password", { email }),
  resetPassword: (token: string, new_password: string) => post<void>("/auth/reset-password", { token, new_password }),
  updateMe: (full_name: string) => post<User>("/auth/me", { full_name }, "PATCH"),
  // reference data
  roles: () => request<Role[]>("/meta/roles"),
  cells: () => request<Cell[]>("/meta/cells"),
  categories: () => request<{ id: number; label: string }[]>("/evaluation-categories"),
  // users
  users: (params: Record<string, string | number | undefined | null> = {}) => request<Page<User>>(`/users${qs(params)}`),
  user: (id: string) => request<User>(`/users/${id}`),
  createUser: (data: { full_name: string; email: string; password: string; role_code: string; cell_id: number | null }) => post<User>("/users", data),
  updateUser: (id: string, data: { full_name?: string; email?: string; cell_id?: number; reason?: string }) => post<User>(`/users/${id}`, data, "PATCH"),
  changeRole: (id: string, role_code: string, cell_id: number | null, reason: string) => post<User>(`/users/${id}/role`, { role_code, cell_id, reason }, "PUT"),
  deactivateUser: (id: string, reason: string) => post<User>(`/users/${id}/deactivate`, { reason }),
  activateUser: (id: string, reason: string) => post<User>(`/users/${id}/activate`, { reason }),
  // evaluations
  evaluate: (data: { member_id: string; new_score: number; comment: string; category_id?: number | null }) => post<{ id: string }>("/evaluations", data),
  evaluations: (params: Record<string, string | number | undefined> = {}) => request<Page<Evaluation>>(`/evaluations${qs(params)}`),
  history: (id: string) => request<History>(`/users/${id}/evaluations`),
  observations: (id: string) => request<{ id: string; author_name: string; author_role: string; body: string; created_at: string }[]>(`/users/${id}/observations`),
  addObservation: (id: string, body: string) => post<void>(`/users/${id}/observations`, { body }),
  decisions: (member_id?: string) => request<{ id: string; member_id: string; member_name: string; decision_type: string; reason: string; created_at: string }[]>(`/decisions${qs({ member_id })}`),
  addDecision: (member_id: string, decision_type: string, reason: string) => post<{ id: string }>("/decisions", { member_id, decision_type, reason }),
  // tasks
  tasks: (params: Record<string, string | number | boolean | undefined> = {}) => request<Page<Task>>(`/tasks${qs(params)}`),
  task: (id: string) => request<Task>(`/tasks/${id}`),
  createTask: (data: { title: string; description: string; priority: string; deadline: string | null; cell_id: number | null; assignee_ids: string[] }) => post<Task>("/tasks", data),
  taskStatus: (id: string, status: string, report?: string) => post<Task>(`/tasks/${id}/status`, { status, report: report || null }),
  taskAssign: (id: string, user_ids: string[]) => post<Task>(`/tasks/${id}/assignees`, { user_ids }),
  taskComment: (id: string, body: string) => post<Task>(`/tasks/${id}/comments`, { body }),
  // notifications / dashboards / reports
  notifications: () => request<{ unread: number; items: Notif[] }>("/notifications"),
  readNotification: (id: string) => post<void>(`/notifications/${id}/read`),
  readAllNotifications: () => post<void>("/notifications/read-all"),
  dashboard: () => request<Dashboard>("/dashboard"),
  cellOverview: (id: number) => request<CellOverview>(`/cells/${id}/overview`),
  report: (params: Record<string, string | number | undefined> = {}) => request<Stats>(`/reports/overview${qs(params)}`),
  async downloadCsv(kind: "members" | "evaluations" | "tasks") {
    const res = await raw(`/reports/export/${kind}.csv`);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") || "")?.[1] || `${kind}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
  },
  // audit
  audit: (params: Record<string, string | number | undefined> = {}) => request<Page<AuditEntry>>(`/audit-logs${qs(params)}`),
  verifyAudit: () => request<{ intact: boolean; first_broken_seq: number | null }>("/audit-logs/verify"),
};
