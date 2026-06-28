import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Habit, HabitStats } from './src/types';
import { loadHabits, saveHabits } from './src/storage';
import HabitList from './src/components/HabitList';

function getToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function computeStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;

  const today = getToday();
  const sorted = [...completedDates].sort().reverse(); // newest first

  // Check if the most recent completion is today or yesterday
  const latest = sorted[0];
  if (latest !== today && latest !== getDateDaysAgo(1)) {
    return 0; // streak broken
  }

  // Count consecutive days backwards
  let streak = 0;
  let checkDate = latest === today ? today : getDateDaysAgo(1);

  for (const date of sorted) {
    if (date === checkDate) {
      streak++;
      // move checkDate back one day
      const d = new Date(checkDate);
      d.setDate(d.getDate() - 1);
      checkDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } else if (date < checkDate) {
      break; // gap found
    }
    // if date > checkDate, skip (duplicate or future — shouldn't happen)
  }

  return streak;
}

function buildStats(habits: Habit[]): HabitStats[] {
  const today = getToday();
  return habits.map((habit) => ({
    habit,
    streak: computeStreak(habit.completedDates),
    completedToday: habit.completedDates.includes(today),
    completionRate: 0, // not needed for the basic view
  }));
}

export default function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [stats, setStats] = useState<HabitStats[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load from storage on mount
  useEffect(() => {
    loadHabits().then((data) => {
      setHabits(data);
      setLoaded(true);
    });
  }, []);

  // Recompute stats whenever habits change
  useEffect(() => {
    setStats(buildStats(habits));
  }, [habits]);

  const persistAndRefresh = useCallback((updated: Habit[]) => {
    setHabits(updated);
    saveHabits(updated);
  }, []);

  const handleToggle = useCallback(
    (id: string) => {
      const today = getToday();
      const updated = habits.map((h) => {
        if (h.id !== id) return h;
        const isCompleted = h.completedDates.includes(today);
        return {
          ...h,
          completedDates: isCompleted
            ? h.completedDates.filter((d) => d !== today)
            : [...h.completedDates, today],
        };
      });
      persistAndRefresh(updated);
    },
    [habits, persistAndRefresh]
  );

  const handleAdd = useCallback(
    (name: string) => {
      const newHabit: Habit = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        name,
        completedDates: [],
        createdAt: getToday(),
      };
      persistAndRefresh([...habits, newHabit]);
    },
    [habits, persistAndRefresh]
  );

  const handleDelete = useCallback(
    (id: string) => {
      persistAndRefresh(habits.filter((h) => h.id !== id));
    },
    [habits, persistAndRefresh]
  );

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
        <Text style={styles.title}>Habit Tracker</Text>
        <Text style={styles.date}>
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </Text>

        {total > 0 && (
          <View style={styles.progressSection}>
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>
                Today's progress
              </Text>
              <Text style={styles.progressCount}>
                {completedToday} / {total}
              </Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[styles.progressFill, { width: `${progressPercent}%` }]}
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
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#9ca3af',
  },
  header: {
    backgroundColor: '#fff',
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  date: {
    fontSize: 15,
    color: '#6b7280',
    marginTop: 4,
  },
  progressSection: {
    marginTop: 18,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  progressCount: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '700',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 4,
  },
  doneText: {
    fontSize: 14,
    color: '#10b981',
    fontWeight: '600',
    marginTop: 10,
    textAlign: 'center',
  },
});
