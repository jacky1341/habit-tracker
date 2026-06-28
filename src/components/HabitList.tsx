import React from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { HabitStats } from "../types";
import HabitItem from "./HabitItem";
import AddHabit from "./AddHabit";

interface Props {
  stats: HabitStats[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (name: string) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export default function HabitList({
  stats,
  onToggle,
  onDelete,
  onAdd,
  onRefresh,
  refreshing,
}: Props) {
  if (stats.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📋</Text>
        <Text style={styles.emptyTitle}>No habits yet</Text>
        <Text style={styles.emptySubtitle}>
          Add your first habit to start tracking
        </Text>
        <AddHabit onAdd={onAdd} />
      </View>
    );
  }

  return (
    <FlatList
      data={stats}
      keyExtractor={(item) => item.habit.id}
      contentContainerStyle={styles.list}
      refreshing={refreshing}
      onRefresh={onRefresh}
      ListHeaderComponent={<AddHabit onAdd={onAdd} />}
      renderItem={({ item }) => (
        <HabitItem
          habit={item.habit}
          streak={item.streak}
          completedToday={item.completedToday}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: 40,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 15,
    color: "#9ca3af",
    textAlign: "center",
    marginBottom: 10,
  },
});
