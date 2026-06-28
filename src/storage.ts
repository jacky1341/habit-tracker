import AsyncStorage from '@react-native-async-storage/async-storage';
import { Habit } from './types';

const HABITS_KEY = '@habit-tracker/habits';

export async function loadHabits(): Promise<Habit[]> {
  try {
    const json = await AsyncStorage.getItem(HABITS_KEY);
    if (json) {
      return JSON.parse(json);
    }
  } catch (e) {
    console.warn('Failed to load habits', e);
  }
  return [];
}

export async function saveHabits(habits: Habit[]): Promise<void> {
  try {
    await AsyncStorage.setItem(HABITS_KEY, JSON.stringify(habits));
  } catch (e) {
    console.warn('Failed to save habits', e);
  }
}
