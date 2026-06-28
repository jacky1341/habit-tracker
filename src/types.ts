export interface Habit {
  id: string; // UUID
  userId: string; // from auth.user.id
  name: string;
  completedDates: string[]; // ISO date strings: "2026-06-27"
  createdAt: string;
  updatedAt?: string; // server timestamp
}

export interface HabitStats {
  habit: Habit;
  streak: number;
  completedToday: boolean;
  completionRate: number; // last 7 days, 0-1
}

export type SyncStatus = "pending" | "synced" | "conflict";

export interface PendingOp {
  id: string;
  type: "insert" | "update" | "delete";
  habitId: string;
  payload?: Partial<Habit>;
  timestamp: number;
}
