export interface Habit {
  id: string;
  name: string;
  completedDates: string[]; // ISO date strings: "2026-06-27"
  createdAt: string;
}

export interface HabitStats {
  habit: Habit;
  streak: number;
  completedToday: boolean;
  completionRate: number; // last 7 days, 0-1
}
