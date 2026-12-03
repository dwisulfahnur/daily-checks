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

## Data saved before sign-in

Signed out, the same rows live in the browser's or app's `localStorage` (key `dc.local.v1`): `categories`, `tasks` and `completions` arrays with the same shape, `user_id = 'local'`, and UUID ids made by `crypto.randomUUID()`. A `dirty` flag records whether the person changed anything, so untouched starter data is never uploaded.

On sign-in, `uploadLocalData()` in `src/api/sync.ts` copies it into the account:

1. **Categories:** a local category whose name matches one in the account (case-insensitive) merges into it. This catches the starter Home / Office / Personal Project. The others are inserted with their local ids.
2. **Tasks:** inserted with their local ids, with `category_id` pointed at the merged category.
3. **Completions:** inserted, ignoring any `(task_id, date)` the account already has.

`user_id` is left out, so the column default (`auth.uid()`) fills it in. The order is required by the RLS checks below. Everything is an upsert, sent in chunks of 500, so a retry after a partial failure is harmless. Categories and tasks overwrite on `id` (only rows this upload created can match, since the ids are local UUIDs). Completions ignore an existing `(task_id, date)`.

The app keeps writing locally while the upload runs, for example a check from the Mac menu bar. A `rev` counter, bumped on every local write, catches this: after each pass the upload compares `rev` with its snapshot and runs another pass if it changed. The local copy is cleared only after a pass where nothing changed. A delete or uncheck made during the upload is not sent, so the account may still have that row. A Web Locks lock (`navigator.locks`) keeps two open tabs from uploading at once.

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
| `delete_account(code)` | `src/api/account.ts` (RPC) | Checks `code` against the reauthentication code Supabase Auth emailed (`auth.users.reauthentication_token` = hex sha224 of email + code, sent within the last hour), then deletes the calling user from `auth.users`; cascades remove everything else. A wrong code clears the stored one and returns `false`, so codes can't be guessed by retrying. Only for `authenticated` |
