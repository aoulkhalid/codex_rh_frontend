export type Cell = { id: number; code: string; name: string };
export type Num = string | number;
export type User = {
  id: string; full_name: string; email: string; role_code: string; role_label: string;
  is_bureau: boolean; cell: Cell | null; status: "active" | "inactive";
  current_score: Num | null; must_change_password: boolean; created_at: string; last_login_at: string | null;
};
export type Role = { id: number; code: string; label_fr: string; is_bureau: boolean };
export type Page<T> = { items: T[]; total: number; page: number; page_size: number };
export type SessionPayload = { user: User; csrf_token: string };
export type AuditEntry = {
  id: string; seq: number; actor_id: string | null; actor_role: string | null; action: string; target_type: string | null;
  target_id: string | null; old_values: Record<string, unknown> | null; new_values: Record<string, unknown> | null;
  reason: string | null; ip_address: string | null; request_id: string | null; created_at: string; row_hash: string;
};
export type Evaluation = {
  id: string; member_id: string; member_name?: string; evaluator_name: string; evaluator_role: string;
  previous_score: Num; new_score: Num; delta: Num; trend: "up" | "down" | "flat"; comment: string;
  category: string | null; created_at: string;
};
export type History = {
  member_id: string; current_score: Num; previous_score: Num | null; count: number; trend: "up" | "down" | "flat";
  series: { at: string; score: Num }[]; items: Evaluation[];
};
export type Task = {
  id: string; title: string; description: string; status: string; effective_status: string; priority: string;
  deadline: string | null; cell: { id: number; name: string } | null; creator_name: string | null; created_at: string;
  completion_report: string | null; assignees: { id: string; full_name: string }[];
  comments?: { id: string; author_name: string; body: string; created_at: string }[];
};
export type Notif = { id: string; title: string; message: string; is_read: boolean; created_at: string };
export type Stats = {
  totals: { total: number; active: number; inactive: number; bureau: number; members: number; avg_score: number | null };
  distribution: Record<string, number>;
  cells: { id: number; name: string; members: number; active: number; avg_score: number | null }[];
  tasks: { total: number; completed: number; cancelled: number; open: number; overdue: number; pending: number; in_progress: number };
  tasks_by_cell: { id: number; name: string; total: number; completed: number; overdue: number }[];
  evaluations_by_category: { category: string; n: number; avg_delta: number | null }[];
  evaluation_trend: { week: string; n: number; avg_score: number; up: number; down: number }[];
  top: { id: string; full_name: string; cell: string | null; score: number }[];
  bottom: { id: string; full_name: string; cell: string | null; score: number }[];
};
export type Dashboard =
  | { kind: "president" | "rh"; stats: Stats; follow_up: { id: string; full_name: string; cell: string | null; score: number }[];
      recent_evaluations: Evaluation[]; pending_tasks: number;
      recent_actions?: { seq: number; action: string; actor_role: string | null; target_type: string | null; created_at: string }[] }
  | { kind: "bureau" | "member"; my_tasks: Task[]; history: History; cell?: CellOverview };
export type CellOverview = {
  cell: { id: number; code: string; name: string; description: string };
  responsible: { id: string; full_name: string } | null;
  members: { id: string; full_name: string; email: string | null; status: string; score: number | null }[];
  stats: { members: number; active: number; avg_score: number | null; tasks: Stats["tasks"] };
  tasks: Task[]; reports: { id: string; title: string; completion_report: string; updated_at: string }[];
};
