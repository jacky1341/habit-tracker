import { supabase } from "./supabase";
import { Habit } from "../types";

export async function fetchHabits(userId: string): Promise<Habit[]> {
  const { data, error } = await supabase
    .from("habits")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("Failed to fetch habits from Supabase", error);
    return [];
  }

  return data.map((row: any) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    completedDates: Array.isArray(row.completed_dates)
      ? row.completed_dates
      : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function insertHabit(habit: Habit): Promise<Habit | null> {
  const { data, error } = await supabase
    .from("habits")
    .insert({
      id: habit.id,
      user_id: habit.userId,
      name: habit.name,
      completed_dates: habit.completedDates,
      created_at: habit.createdAt,
    })
    .select()
    .single();

  if (error) {
    console.warn("Failed to insert habit to Supabase", error);
    return null;
  }

  return {
    id: data.id,
    userId: data.user_id,
    name: data.name,
    completedDates: Array.isArray(data.completed_dates)
      ? data.completed_dates
      : [],
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function updateHabitDates(
  habitId: string,
  completedDates: string[]
): Promise<boolean> {
  const { error } = await supabase
    .from("habits")
    .update({
      completed_dates: completedDates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", habitId);

  if (error) {
    console.warn("Failed to update habit dates in Supabase", error);
    return false;
  }
  return true;
}

export async function deleteHabitFromDB(habitId: string): Promise<boolean> {
  const { error } = await supabase
    .from("habits")
    .delete()
    .eq("id", habitId);

  if (error) {
    console.warn("Failed to delete habit from Supabase", error);
    return false;
  }
  return true;
}
