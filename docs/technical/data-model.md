# Data model

[← Docs home](../README.md) · [Technical docs](README.md)

Defined in [`supabase/migrations/`](../../supabase/migrations/). TypeScript mirrors live in `src/core/types.ts`.

## Tables

```
auth.users ─┬─ profiles            (1 : 1)
            ├─ categories          (1 : n)
            ├─ tasks ──────────────┐ category_id → categories (set null on delete)
            └─ task_completions ───┘ task_id → tasks (cascade)
```

Every table has a `user_id` (or `id` for profiles) referencing `auth.users` with `on delete cascade`, so deleting a user removes all their data.

### `profiles`

| Column | Notes |
|---|---|
| `id` | = `auth.users.id` |
| `timezone` | IANA name, e.g. `Asia/Jakarta`. Set from the browser on first sign-in; all "days" are computed in it |

### `categories`

| Column | Notes |
|---|---|
| `name` | 1–60 chars |
| `color` | `#rrggbb` |
| `icon` | Emoji, 1–16 chars |
| `sort_order` | Display order |
| `archived_at` | Hidden from pickers when set; tasks keep pointing to it |

### `tasks`

| Column | Notes |
|---|---|
| `title`, `notes` | Title 1–200 chars, notes ≤ 2000 |
| `priority` | `low` · `medium` · `high` |
| `due_time` | Optional time of day |
| `recurrence` | `once` · `daily` · `weekly` |
| `days_of_week` | `0`=Sun … `6`=Sat; required (non-empty) for `weekly` |
| `date` | The day of a `once` task (required for `once`) |
| `start_date` | First day a recurring task applies |
| `archived_at` | Stops a routine from that day on, keeping its history |
| `sort_order` | Manual order tie-breaker |

### `task_completions`

| Column | Notes |
|---|---|
| `task_id` | The task |
| `date` | The user-local day it was done for |
| `completed_at` | When it was checked |

`unique (task_id, date)` — a task can be done at most once per day.

## How the daily reset works

A task is **done on day D** if and only if a `task_completions` row exists for `(task_id, D)`.

- Checking a task inserts a row; unchecking deletes it.
- On a new day there is no row yet, so every routine shows as not done. **No cron job or reset step exists.**
- Old rows stay, which is exactly the history the heatmap and streaks read.

Which tasks appear on a given day is decided in code — see [Scheduling & streaks](scheduling-and-streaks.md).

## Archive vs delete

| Action | Effect |
|---|---|
| **Archive** a task | Stops it from today on; past days and streaks keep it |
| **Delete** a task | Removes the task and all its completions |

Known limitation: editing a routine's schedule (e.g. daily → weekdays) also changes how past days are counted in history and streaks, because schedules aren't versioned.

## Row Level Security

All four tables have RLS enabled. Each policy allows a row only when it belongs to `auth.uid()`:

- `profiles`: `id = auth.uid()`
- `categories`: `user_id = auth.uid()`
- `tasks`: own rows, **and** `category_id` must be one of the user's categories
- `task_completions`: own rows, **and** `task_id` must be one of the user's tasks

`0002_hardening.sql` also revokes all table access from the `anon` role, so signed-out requests see nothing.

## Database functions

| Function | Called by | Does |
|---|---|---|
| `handle_new_user()` | Trigger on `auth.users` insert | Creates the profile and the three starter categories. Not callable by clients |
| `delete_account()` | `src/api/account.ts` (RPC) | Deletes the calling user from `auth.users`; cascades remove everything else. Only for `authenticated` |
