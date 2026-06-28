# Habit Tracker

A simple daily habit tracker built with [Expo](https://expo.dev) and React Native.

## Features

- **Add habits** — create habits you want to track daily
- **Daily check-off** — tap a habit to mark it complete for today
- **Streak tracking** — each habit shows a 🔥 streak counter of consecutive days
- **Progress bar** — see at a glance how many habits you've completed today
- **Persistent storage** — habits survive app restarts via AsyncStorage
- **Delete habits** — long-press any habit to remove it

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer)
- [Expo Go](https://expo.dev/go) on your phone (available on App Store / Play Store)

### Install & Run

```bash
npm install
npm start
```

Scan the QR code with Expo Go, or press `a` for Android emulator / `i` for iOS simulator.

## Project structure

```
src/
├── types.ts          # Habit and HabitStats interfaces
├── storage.ts        # AsyncStorage persistence layer
└── components/
    ├── HabitItem.tsx  # Single habit row (checkbox + name + streak)
    ├── AddHabit.tsx   # Text input + Add button
    └── HabitList.tsx  # FlatList with empty state
App.tsx               # Root component — owns all state
app.json              # Expo configuration
```

## Built with

- [Expo SDK 54](https://docs.expo.dev/)
- [React Native 0.81](https://reactnative.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [AsyncStorage](https://react-native-async-storage.github.io/async-storage/)
