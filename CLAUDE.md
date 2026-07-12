# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Expo SDK 54 + React Native habit tracker with Supabase backend. Email/password auth, cache-first local persistence, and background sync. Single screen (no navigation library).

## Commands

```bash
npm start              # Start Expo dev server (QR code for Expo Go)
npm run android        # Start + auto-open on Android emulator
npm run ios            # Start + auto-open on iOS simulator (macOS only)
npm run web            # Start + auto-open in browser
```

No test runner or linter is configured yet.

## Architecture

**Auth gate pattern.** `App.tsx` renders one of three states: loading spinner → `AuthScreen` (no session) → `MainApp` (authenticated, receives `userId`). Supabase session is persisted in AsyncStorage; `onAuthStateChange` listener automatically switches between auth and main views on login/logout.

```
App.tsx (auth gate)
├── AuthScreen          — email/password login + signup, calls supabase.auth
└── MainApp(userId)
    ├── Header          — title, date, progress bar, logout button
    └── HabitList
        ├── AddHabit    — text input + Add button
        └── HabitItem[] — checkbox, name, streak badge, long-press delete
```

**Data flow (cache-first, three-tier):**

```
UI (App.tsx)
  → storage.ts (service facade — public API)
      → AsyncStorage (local cache — instant, works offline)
      → db.ts (Supabase — background sync)
```

- **Reads**: cache returned instantly; Supabase syncs in background (fire-and-forget, errors are swallowed)
- **Writes**: cache updated optimistically → op enqueued to pending queue → immediate sync attempted → if sync fails, op stays queued for next online window
- **Pending queue**: persisted in AsyncStorage under `@habit-tracker/pending-ops`. `syncPendingOps()` drains it by replaying each op against Supabase; failed ops remain queued.

All mutations from UI are async — `handleToggle`, `handleAdd`, `handleDelete` call the service facade, then re-read cache to refresh state.

**Persistence layer** ([src/storage.ts](src/storage.ts)): five exported functions — `getHabits`, `addHabit`, `toggleHabit`, `removeHabit`, `syncPendingOps`. All require `userId` as first argument. Internally uses two AsyncStorage keys: `@habit-tracker/cached-habits` (full Habit array) and `@habit-tracker/pending-ops` (PendingOp queue). Returns empty array on any failure.

**Supabase layer** ([src/lib/supabase.ts](src/lib/supabase.ts)): client init with `react-native-url-polyfill/auto`, AsyncStorage for session persistence, `detectSessionInUrl: false`. Credentials from `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in [.env](.env).

**Database layer** ([src/lib/db.ts](src/lib/db.ts)): raw Supabase queries — `fetchHabits`, `insertHabit`, `updateHabitDates`, `deleteHabitFromDB`. Maps between camelCase (app) and snake_case (Postgres). All queries scoped by `user_id`.

**Data model** ([src/types.ts](src/types.ts)):
- `Habit` — id (UUID via `crypto.randomUUID()`), `userId`, name, `completedDates` (ISO date strings), `createdAt`, `updatedAt` (optional, set by server)
- `HabitStats` — a Habit plus computed `streak`, `completedToday`, `completionRate`
- `PendingOp` — `id`, `type` (insert/update/delete), `habitId`, `payload` (partial Habit), `timestamp`
- `SyncStatus` — `"pending" | "synced" | "conflict"`

**Streak logic** (in `App.tsx`): `computeStreak()` sorts dates descending, checks latest is today or yesterday, counts backward until a gap. Returns 0 if latest entry is older than yesterday.

**Supabase schema** (runs in SQL Editor):

```sql
CREATE TABLE habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  completed_dates JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users own their habits" ON habits FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

Row-Level Security enforces user data isolation — every query includes `user_id = auth.uid()`.

## Key patterns

- **React version is locked** — `react@19.1.0` must match the renderer bundled in `react-native@0.81.5`. Do not upgrade react without also upgrading react-native, or the app will crash with "Incompatible React versions".
- **No navigation library** — auth vs. main is a conditional render in `App.tsx`, not a navigator. If adding screens, install `expo-router`.
- **`detectSessionInUrl: false`** is required in the Supabase client config — this is a browser-only feature that crashes in React Native.
- **Delete is destructive** — `HabitItem` uses `Alert.alert` on long-press before calling `onDelete`.
- **Visual design** — green (#10b981) primary, gray (#f3f4f6) background, white cards, completed items get light green (#f0fdf6) with strikethrough.
- **Placeholder assets** exist at `assets/*.png` — green solid-color PNGs generated programmatically. Replace with real app icons before store submission.
- **New architecture enabled** — `"newArchEnabled": true` in `app.json`.
