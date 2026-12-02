# Development workflow

[← Docs home](../README.md) · [Technical docs](README.md)

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Vite dev server on http://localhost:5173 |
| `npm test` | Vitest unit tests (`src/**/*.test.ts`) |
| `npm run test:watch` | Tests in watch mode |
| `npm run lint` | oxlint |
| `npm run build` | Type-check (`tsc -b`) + production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run desktop:dev` / `desktop:build` | macOS app — see [macOS app](macos.md) |
| `npx tauri ios dev` | iOS app — see [iOS app](ios.md) |
| `npm run release -- <bump>` | macOS release — see [Releasing](releasing.md) |

## Before you commit

```bash
npm test && npm run lint && npm run build
```

If you touched `src-tauri/`, also run `cargo check` there (add `--target aarch64-apple-ios-sim` to check the iOS build).

## Tests

Unit tests cover the pure logic in `src/core/` (scheduling rules, weekday handling, start/archive boundaries, timezone day boundaries, streak breaks). New rules about *which tasks show when* or *how streaks count* belong in `src/core` with a test, not in a component.

## Commit rules

The full rules are in [`.claude/skills/commit/SKILL.md`](../../.claude/skills/commit/SKILL.md). In short:

- **One change per commit**: one feature, fix, refactor, docs update or chore. Split unrelated changes even inside one file.
- **Single-line Conventional Commit message**, no body:

  ```
  <type>(<scope>): <summary>
  ```

- Types: `feat`, `fix`, `refactor`, `perf`, `style`, `docs`, `test`, `build`, `ci`, `chore`.
- Scopes: `desktop`, `ios`, `landing`, `auth`, `today`, `history`, `categories`, `db`, `release`, `deploy` (omit when nothing fits).
- Imperative, lowercase after the colon, no trailing period, ≤ 72 characters.

```
feat(desktop): add New Task item to menu bar menu
fix(today): keep date in sync after midnight
docs: add modular documentation under docs/
```

## Pushing

Pushing `main` deploys the website (Cloudflare rebuild). Push when the change is ready to go live.

## Database changes

Add a new numbered file in `supabase/migrations/` (`0004_….sql`) — never edit an applied one. Keep RLS on every new table, and update [Data model](data-model.md).
