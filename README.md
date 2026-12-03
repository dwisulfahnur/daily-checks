# ☑️ Daily Checks

A personal daily checklist for home, office and personal projects, synced across devices: web, phone (PWA), macOS and iOS.

**Features:** custom categories · recurring routines (every day / chosen weekdays) that reset automatically · one-off tasks with an overdue list · priority & due time · history heatmap & streaks · macOS menu bar with today's tasks.

**Stack:** React + Vite + TypeScript, Tailwind CSS, TanStack Query, Supabase (Postgres + Auth + RLS), Tauri v2 for the native apps.

## Quick start

```bash
npm install
cp .env.example .env   # set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev            # http://localhost:5173
```

You need a Supabase project with the migrations in `supabase/migrations/` applied. See [Supabase setup](docs/technical/supabase.md).

## Documentation

Docs are in [`docs/`](docs/README.md), in two parts:

- **[User guide](docs/user-guide/README.md)**: [Get the app](docs/user-guide/get-the-app.md) · [Sign in & your account](docs/user-guide/account.md) · [Your day](docs/user-guide/your-day.md) · [Categories](docs/user-guide/categories.md) · [History & streaks](docs/user-guide/history-and-streaks.md) · [Mac menu bar](docs/user-guide/mac-menu-bar.md) · [FAQ](docs/user-guide/faq.md)
- **[Technical docs](docs/technical/README.md)**: [Overview](docs/technical/overview.md) · [Getting started](docs/technical/getting-started.md) · [Supabase setup](docs/technical/supabase.md) · [Architecture](docs/technical/architecture.md) · [Data model](docs/technical/data-model.md) · [Scheduling & streaks](docs/technical/scheduling-and-streaks.md) · [Web deploy](docs/technical/deploy-web.md) · [macOS app](docs/technical/macos.md) · [iOS app](docs/technical/ios.md) · [App Store](docs/technical/app-store.md) · [Releasing](docs/technical/releasing.md) · [Development workflow](docs/technical/development.md) · [Troubleshooting](docs/technical/troubleshooting.md)
