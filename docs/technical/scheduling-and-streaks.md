# Scheduling & streaks

[← Docs home](../README.md) · [Technical docs](README.md)

All rules here are pure functions in [`src/core/`](../../src/core/), covered by `src/core/core.test.ts`.

## Days and timezones (`dates.ts`)

- A day is a `DateKey` string, `yyyy-MM-dd`.
- "Today" is computed in the user's profile timezone (`todayKey(tz)`), not the device's clock zone or UTC. The timezone is copied from the browser on first sign-in.
- Date arithmetic (`addDays`, `dateRange`, `weekdayOf`, …) works on UTC-midnight dates, so daylight-saving changes can't shift a day.
- If the app stays open past midnight, the Today screen (and the macOS menu bar list) moves to the new day within a minute.

## Is a task on the list for day D? (`schedule.ts`)

`isScheduledOn(task, day, tz)`:

| `recurrence` | Shown on day D when… |
|---|---|
| `once` | `date === D` |
| `daily` | `D >= start_date` |
| `weekly` | `D >= start_date` and D's weekday is in `days_of_week` |

…and, for any task, it wasn't archived before D (an archived task stops from the day it was archived, in the user's timezone).

`tasksForDate(tasks, day, tz)` filters a list with that rule.

## Overdue

`overdueTasks(tasks, done, today)` returns `once` tasks dated before today that have no completion. They appear in the red **Overdue** card on Today with **Move to today**, check and delete actions.

## Sort order

`sortTasks(tasks, isDone)`:

1. Not done before done
2. Priority: high → medium → low
3. Due time, earliest first (no due time last)
4. `sort_order`

On the Today screen, tasks are grouped by category (in category order, uncategorised last), then sorted inside each group.

## Day stats

`dayStats(tasks, done, day, tz)` → `{ date, scheduled, done }` for one day. Used by the date header's progress ring and the History heatmap.

## Streaks (`streaks.ts`)

| Function | Meaning |
|---|---|
| `taskStreak(task, done, today, tz)` | Consecutive **scheduled** days (ending today) on which this routine was done. Days it isn't scheduled are skipped |
| `overallStreak(tasks, done, today, tz)` | Consecutive "perfect" days — every scheduled task done. Days with nothing scheduled are skipped |
| `bestStreak(tasks, done, from, to, tz)` | Longest run of perfect days in a range |

For both current streaks, **today counts if finished, but an unfinished today doesn't break the streak yet** — it only breaks once the day is over.

## Where these are used

| Function | Used by |
|---|---|
| `tasksForDate`, `sortTasks`, `overdueTasks` | `src/pages/Today.tsx`, `src/components/DesktopTraySync.tsx` |
| `dayStats` | `src/components/DayHeader.tsx`, `src/pages/History.tsx` |
| `taskStreak` | Streak badge on each routine in Today |
| `overallStreak`, `bestStreak` | `src/pages/History.tsx` |
