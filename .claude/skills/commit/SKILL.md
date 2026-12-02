---
name: commit
description: Commit changes in this repo as small, focused Conventional Commits with a single-line message each. Use whenever the user asks to commit, make commits, or save work to git.
---

# Commit rules for this repo

## The rules

1. **One change per commit.** Each commit covers exactly one feature, fix, refactor, docs update or chore. Never mix unrelated changes, even when they touch the same file.
2. **Single-line message.** Only a subject line: no body, no bullet list, no blank line plus details.
3. **Conventional Commits format:**

   ```
   <type>(<optional scope>): <summary>
   ```

   | Type | Use for |
   |---|---|
   | `feat` | A new user-facing feature or capability |
   | `fix` | A bug fix |
   | `refactor` | Code change with no behavior change |
   | `perf` | Performance improvement |
   | `style` | Formatting only (no logic change) |
   | `docs` | README, comments, docs only |
   | `test` | Adding or changing tests only |
   | `build` | Dependencies, build tooling, bundler config |
   | `ci` | CI workflows |
   | `chore` | Housekeeping (gitignore, config, cleanup) |

   Scopes used in this repo: `desktop` (Tauri macOS app in `src-tauri/`), `ios` (Tauri iOS app, `src-tauri/gen/apple/`), `landing`, `auth`, `today`, `history`, `categories`, `db` (Supabase migrations), `release`, `deploy`. Omit the scope when nothing fits.

4. **Summary style:** imperative mood ("add", not "added"/"adds"), lowercase after the colon, no trailing period, at most 72 characters for the whole line.
5. **Breaking changes:** mark with `!` after the type/scope, e.g. `feat(db)!: rename tasks.date to tasks.due_date`.

Examples from this repo:

```
feat(desktop): add Tauri macOS app with code-based sign-in
feat(desktop): add menu bar icon and keep app running when window closes
feat(landing): add download section for Mac, Windows and browser
chore: ignore Tauri build output and installers
docs: list landing and legal pages in project layout
```

## Procedure

1. **Survey the changes:** `git status -s`, `git diff`, and `git diff --cached`. Read untracked files too.
2. **Group them** into logical changes, one group per commit. Order the groups so each commit builds on the previous one (e.g. a feature before the docs or release script that depends on it).
3. **When one file holds several changes**, split it across commits. `git add -p` is interactive and can't be used here, so stage an intermediate version of the file directly into the index without touching the working tree:

   ```bash
   # stage <text> as the content of <path> (working-tree file stays as it is)
   h=$(printf '%s' "$text" | git hash-object -w --stdin)
   git update-index --add --cacheinfo 100644,"$h","$path"   # 100755 for executables
   ```

   Build the intermediate text from the final file by removing the lines that belong to later commits. The last commit then stages the real file with `git add`.
4. **Commit each group** with `git commit -m "<type>(<scope>): <summary>"`.
5. **Verify:**
   - `git show --stat <sha>` for each new commit: only the files for that change.
   - `git status --porcelain` is empty at the end (or only shows what the user chose to leave out).
   - `git log --oneline -<n>` and show the user the list.

## Safety

- **Never commit secrets:** `.env`, `.env.local`, the Supabase service_role key, the Resend API key, Apple notarization passwords, `.p12` certificates. Only the Supabase anon key is safe in client code.
- **Never commit build output:** `dist/`, `src-tauri/target/`, `release/`, `*.dmg`, `*.exe`, `*.msi`.
- **Don't push** unless the user asks. Pushing `main` triggers a Cloudflare rebuild of the live site.
- Commit on `main` only if that's where the user is working; don't create branches unless asked.
- If unsure whether two changes are one feature or two, prefer two commits.
