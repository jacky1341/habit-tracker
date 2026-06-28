import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
} from "react-native";
import { Session } from "@supabase/supabase-js";
import { supabase } from "./src/lib/supabase";
import { Habit, HabitStats } from "./src/types";
import { getHabits, addHabit, toggleHabit, removeHabit } from "./src/storage";
import HabitList from "./src/components/HabitList";
import AuthScreen from "./src/components/AuthScreen";

// ── Date helpers ──────────────────────────────────────────────

function getToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function computeStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;

  const today = getToday();
  const sorted = [...completedDates].sort().reverse();

  const latest = sorted[0];
  if (latest !== today && latest !== getDateDaysAgo(1)) {
    return 0;
  }

  let streak = 0;
  let checkDate = latest === today ? today : getDateDaysAgo(1);

  for (const date of sorted) {
    if (date === checkDate) {
      streak++;
      const d = new Date(checkDate);
      d.setDate(d.getDate() - 1);
      checkDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (date < checkDate) {
      break;
    }
  }

  return streak;
}

function buildStats(habits: Habit[]): HabitStats[] {
  const today = getToday();
  return habits.map((habit) => ({
    habit,
    streak: computeStreak(habit.completedDates),
    completedToday: habit.completedDates.includes(today),
    completionRate: 0,
  }));
}

// ── MainApp (authenticated) ───────────────────────────────────

function MainApp({ userId }: { userId: string }) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [stats, setStats] = useState<HabitStats[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const data = await getHabits(userId);
    setHabits(data);
    setLoaded(true);
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setStats(buildStats(habits));
  }, [habits]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleToggle = useCallback(
    async (id: string) => {
      await toggleHabit(userId, id);
      const data = await getHabits(userId);
      setHabits(data);
    },
    [userId]
  );

  const handleAdd = useCallback(
    async (name: string) => {
      await addHabit(userId, name);
      const data = await getHabits(userId);
      setHabits(data);
    },
    [userId]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await removeHabit(userId, id);
      const data = await getHabits(userId);
      setHabits(data);
    },
    [userId]
  );

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const completedToday = stats.filter((s) => s.completedToday).length;
  const total = stats.length;
  const progressPercent = total > 0 ? (completedToday / total) * 100 : 0;

  if (!loaded) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#f3f4f6" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.title}>Habit Tracker</Text>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.date}>
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </Text>
        </View>

        {total > 0 && (
          <View style={styles.progressSection}>
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>Today's progress</Text>
              <Text style={styles.progressCount}>
                {completedToday} / {total}
              </Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progressPercent}%` },
                ]}
              />
            </View>
            {completedToday === total && total > 0 && (
              <Text style={styles.doneText}>🎉 All done for today!</Text>
            )}
          </View>
        )}
      </View>

      {/* Habit List */}
      <HabitList
        stats={stats}
        onToggle={handleToggle}
        onDelete={handleDelete}
        onAdd={handleAdd}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />
    </SafeAreaView>
  );
}

// ── App root (auth gate) ──────────────────────────────────────

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoaded(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!authLoaded) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return <MainApp userId={session.user.id} />;
}

// ── Styles ────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#9ca3af",
  },
  header: {
    backgroundColor: "#fff",
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 3,
  },
  headerTop: {
    marginBottom: 4,
  },
  headerTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
  },
  logoutText: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "500",
  },
  date: {
    fontSize: 15,
    color: "#6b7280",
    marginTop: 4,
  },
  progressSection: {
    marginTop: 18,
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    color: "#6b7280",
    fontWeight: "500",
  },
  progressCount: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "700",
  },
  progressBar: {
    height: 8,
    backgroundColor: "#e5e7eb",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#10b981",
    borderRadius: 4,
  },
  doneText: {
    fontSize: 14,
    color: "#10b981",
    fontWeight: "600",
    marginTop: 10,
    textAlign: "center",
  },
});
