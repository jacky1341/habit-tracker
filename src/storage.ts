import AsyncStorage from "@react-native-async-storage/async-storage";
import { Habit, PendingOp } from "./types";
import {
  fetchHabits,
  insertHabit,
  updateHabitDates,
  deleteHabitFromDB,
} from "./lib/db";

const HABITS_CACHE_KEY = "@habit-tracker/cached-habits";
const PENDING_OPS_KEY = "@habit-tracker/pending-ops";

// ── Local cache ──────────────────────────────────────────────

async function loadCache(): Promise<Habit[]> {
  try {
    const json = await AsyncStorage.getItem(HABITS_CACHE_KEY);
    if (json) return JSON.parse(json);
  } catch (e) {
    console.warn("Failed to load cache", e);
  }
  return [];
}

async function saveCache(habits: Habit[]): Promise<void> {
  try {
    await AsyncStorage.setItem(HABITS_CACHE_KEY, JSON.stringify(habits));
  } catch (e) {
    console.warn("Failed to save cache", e);
  }
}

// ── Pending operations queue (offline resilience) ────────────

async function loadPendingOps(): Promise<PendingOp[]> {
  try {
    const json = await AsyncStorage.getItem(PENDING_OPS_KEY);
    if (json) return JSON.parse(json);
  } catch (e) {
    console.warn("Failed to load pending ops", e);
  }
  return [];
}

async function savePendingOps(ops: PendingOp[]): Promise<void> {
  try {
    await AsyncStorage.setItem(PENDING_OPS_KEY, JSON.stringify(ops));
  } catch (e) {
    console.warn("Failed to save pending ops", e);
  }
}

async function enqueueOp(op: PendingOp): Promise<void> {
  const ops = await loadPendingOps();
  ops.push(op);
  await savePendingOps(ops);
}

// ── Background sync ──────────────────────────────────────────

async function syncFromServer(userId: string): Promise<Habit[]> {
  const serverHabits = await fetchHabits(userId);
  if (serverHabits.length > 0) {
    // Merge: server wins on updatedAt, but preserve local-only habits
    const local = await loadCache();
    const serverIds = new Set(serverHabits.map((h) => h.id));

    // Keep local habits that haven't been synced yet (not on server)
    const localOnly = local.filter(
      (h) => !serverIds.has(h.id) && h.userId === userId
    );

    // Merge: server habits + unsynced local habits
    const merged = [...serverHabits, ...localOnly];
    await saveCache(merged);
    return merged;
  }
  return await loadCache();
}

// ── Drain pending queue ──────────────────────────────────────

export async function syncPendingOps(userId: string): Promise<void> {
  const ops = await loadPendingOps();
  if (ops.length === 0) return;

  const remaining: PendingOp[] = [];

  for (const op of ops) {
    let success = false;
    try {
      switch (op.type) {
        case "insert":
          if (op.payload) {
            const result = await insertHabit(op.payload as Habit);
            success = !!result;
          }
          break;
        case "update":
          if (op.payload?.completedDates) {
            success = await updateHabitDates(
              op.habitId,
              op.payload.completedDates
            );
          }
          break;
        case "delete":
          success = await deleteHabitFromDB(op.habitId);
          break;
      }
    } catch (e) {
      console.warn("Failed to sync op", op.id, e);
    }
    if (!success) remaining.push(op);
  }

  await savePendingOps(remaining);
}

// ── Public API (called by components) ─────────────────────────

export async function getHabits(userId: string): Promise<Habit[]> {
  // 1. Return cache instantly
  const cached = await loadCache();
  const userHabits = cached.filter((h) => h.userId === userId);

  // 2. Background: sync from server + drain pending ops
  syncFromServer(userId).catch(() => {});
  syncPendingOps(userId).catch(() => {});

  return userHabits;
}

export async function addHabit(
  userId: string,
  name: string
): Promise<Habit> {
  const habit: Habit = {
    id: crypto.randomUUID(),
    userId,
    name,
    completedDates: [],
    createdAt: new Date().toISOString(),
  };

  // Optimistic: write to cache immediately
  const cached = await loadCache();
  cached.push(habit);
  await saveCache(cached);

  // Enqueue for server sync
  await enqueueOp({
    id: crypto.randomUUID(),
    type: "insert",
    habitId: habit.id,
    payload: habit,
    timestamp: Date.now(),
  });

  // Attempt immediate sync
  syncPendingOps(userId).catch(() => {});

  return habit;
}

export async function toggleHabit(
  userId: string,
  habitId: string
): Promise<void> {
  const cached = await loadCache();
  const habit = cached.find((h) => h.id === habitId && h.userId === userId);
  if (!habit) return;

  // Optimistic: update cache
  const today = new Date().toISOString().slice(0, 10);
  const isCompleted = habit.completedDates.includes(today);
  habit.completedDates = isCompleted
    ? habit.completedDates.filter((d) => d !== today)
    : [...habit.completedDates, today];

  await saveCache(cached);

  // Enqueue for server sync
  await enqueueOp({
    id: crypto.randomUUID(),
    type: "update",
    habitId,
    payload: { completedDates: habit.completedDates },
    timestamp: Date.now(),
  });

  // Attempt immediate sync
  syncPendingOps(userId).catch(() => {});
}

export async function removeHabit(
  userId: string,
  habitId: string
): Promise<void> {
  // Optimistic: remove from cache
  const cached = await loadCache();
  const filtered = cached.filter(
    (h) => !(h.id === habitId && h.userId === userId)
  );
  await saveCache(filtered);

  // Enqueue for server sync
  await enqueueOp({
    id: crypto.randomUUID(),
    type: "delete",
    habitId,
    timestamp: Date.now(),
  });

  // Attempt immediate sync
  syncPendingOps(userId).catch(() => {});
}
