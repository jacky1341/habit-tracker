import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Habit } from '../types';

interface Props {
  habit: Habit;
  streak: number;
  completedToday: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function HabitItem({
  habit,
  streak,
  completedToday,
  onToggle,
  onDelete,
}: Props) {
  const handleLongPress = () => {
    Alert.alert(
      'Delete Habit',
      `Remove "${habit.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(habit.id),
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <TouchableOpacity
      style={[styles.container, completedToday && styles.containerCompleted]}
      onPress={() => onToggle(habit.id)}
      onLongPress={handleLongPress}
      activeOpacity={0.7}
    >
      <View style={styles.checkbox}>
        {completedToday && <Text style={styles.checkmark}>✓</Text>}
      </View>

      <View style={styles.info}>
        <Text
          style={[styles.name, completedToday && styles.nameCompleted]}
          numberOfLines={1}
        >
          {habit.name}
        </Text>
      </View>

      <View style={styles.streakBadge}>
        <Text style={styles.streakIcon}>🔥</Text>
        <Text style={styles.streakCount}>{streak}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 5,
    padding: 16,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  containerCompleted: {
    backgroundColor: '#f0fdf6',
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  checkmark: {
    color: '#10b981',
    fontSize: 15,
    fontWeight: '700',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    color: '#1f2937',
    fontWeight: '500',
  },
  nameCompleted: {
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  streakIcon: {
    fontSize: 13,
  },
  streakCount: {
    fontSize: 13,
    fontWeight: '700',
    color: '#d97706',
  },
});
