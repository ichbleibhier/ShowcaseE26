/* The stored shapes, as the web app writes them (index.html). Loads are strings as typed
   ("90") or numbers; both are read with parseFloat, exactly as the web app does. These
   types describe; they never reshape. A native copy writes the same JSON the web copy
   reads, so an account moves between the two without a migration. */
export type Side = "L" | "R";
export type Num = number | string | null | undefined;

export interface SideRecord { weight?: Num; reps?: Num; rpe?: Num; done?: boolean; gap?: number | null; [k: string]: unknown }
export interface SetRecord {
  weight?: Num; reps?: Num; rpe?: Num; done?: boolean; rest?: number | null; side?: Side;
  sides?: Partial<Record<Side, SideRecord>>; [k: string]: unknown;
}
export interface Entry {
  name?: string; sets?: (SetRecord | null)[]; perSide?: boolean; startSide?: Side;
  planWeight?: Num; bwOn?: Num; preConvert?: { sets?: (SetRecord | null)[] }; [k: string]: unknown;
}
export interface Session {
  id: string; date?: string; startedAt?: number; finishedAt?: number; edited?: number;
  entries?: Entry[]; unit?: "lb" | "kg"; [k: string]: unknown;
}
export interface PlanLogItem { at: number; kind?: string; day?: string; name?: string; [k: string]: unknown }
/* The state is very wide (index.html BACKUP_FIELDS lists ~120 keys). Native code touches
   the fields it understands and carries every other one through untouched. */
export interface State { sessions?: Session[]; savedAt?: number; prefs?: Record<string, unknown>; [k: string]: unknown }
