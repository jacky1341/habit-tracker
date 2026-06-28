# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Expo SDK 54 + React Native habit tracker app. Single-screen demo with habit CRUD, daily check-off, and streak tracking. Persists to AsyncStorage.

## Commands

```bash
npm start              # Start Expo dev server (QR code for Expo Go)
npm run android        # Start + auto-open on Android emulator
npm run ios            # Start + auto-open on iOS simulator (macOS only)
npm run web            # Start + auto-open in browser
```

No test runner or linter is configured yet.

## Architecture

**Flat component tree, no navigation.** `App.tsx` is the root — it owns all state, computes derived stats, and passes callbacks down.

```
App.tsx
├── Header (inline in App.tsx — title, date, progress bar)
└── HabitList
    ├── AddHabit (text input + Add button)
    └── HabitItem[] (checkbox, name, streak badge)
```

**Data flow is unidirectional:**
- `Habit[]` is the single source of truth in `App.tsx` state
- `HabitStats[]` is derived from habits via `buildStats()` and never stored
- All mutations (`handleAdd`, `handleToggle`, `handleDelete`) create new arrays and pass them to `persistAndRefresh()`, which updates both React state and AsyncStorage
- Components receive callbacks, never mutate data directly

**Persistence layer** ([src/storage.ts](src/storage.ts)): `loadHabits()` and `saveHabits()` wrap AsyncStorage under a single key `@habit-tracker/habits`. Called on mount (load) and after every mutation (save). Returns empty array on any failure — app always degrades gracefully.

**Data model** ([src/types.ts](src/types.ts)):
- `Habit` — id, name, `completedDates` (ISO date strings like `"2026-06-28"`), `createdAt`
- `HabitStats` — a Habit plus computed `streak` (consecutive days ending today or yesterday), `completedToday` (boolean), `completionRate` (0-1, last 7 days; currently hardcoded to 0)

**Streak logic** (in `App.tsx`, not a separate module): `computeStreak()` sorts dates descending, checks the latest entry is today or yesterday, then counts backward until a gap. If the latest entry is older than yesterday, streak is 0.

**Visual design system** — green (#10b981) primary, gray (#f3f4f6) background, white cards with light shadows. Completed items get a light green background (#f0fdf6) with strikethrough text.

## Key patterns

- **No external navigation library** — the app is a single screen. If adding screens, install `expo-router` (file-based routing, already the Expo default template).
- **Habit IDs** are generated with `Date.now().toString(36) + random` — not cryptographically unique but sufficient for this use case.
- **Delete is destructive with confirmation** — `HabitItem` uses React Native's `Alert.alert` on long-press before calling `onDelete`.
- **App icon/splash assets are missing** — `app.json` references `assets/icon.png`, `assets/splash-icon.png`, `assets/adaptive-icon.png`, and `assets/favicon.png` which don't exist. The dev server runs fine without them, but builds will warn.
- **New architecture enabled** — `"newArchEnabled": true` in `app.json`. This uses React Native's New Architecture (Fabric renderer, TurboModules).
