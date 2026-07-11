# aptdnfapt Changes

## Upstream Merge History

- **2026-05-16**: Merged `v1.14.51` (753 commits, v1.14.32–v1.15.1) into `dev`. Major changes: upstream deleted entire Hono backend → all routes now pure Effect HttpApi. Deleted our `routes/instance/index.ts`, `routes/ui.ts`, `routes/instance/prompt-template.ts` (Hono-based) since HttpApi replacements exist. Updated `sidebar-items.tsx` to use `session_working()` + keep our conic-gradient spinner alongside upstream's `<Spinner>` prop. Re-applied terminal tabs onto upstream's restructured `session-side-panel.tsx`. Re-deleted all upstream CI workflows. Upstream already adopted our CSP hashing fix in `shared/ui.ts`. Typecheck has ~350 upstream TUI event-type errors (not ours). Post-merge fix: `pathKey` import was missing in `sidebar-items.tsx` (added). Post-merge fix: `+` button had reverted to upstream's `TooltipKeybind`/`IconButton` (single action) — replaced back with our `DropdownMenu` (Open File + New Terminal). Post-merge fix: prompt-template handler was using old `Instance.worktree` static global → migrated to `InstanceState.context` per-request pattern matching upstream's Effect HttpApi architecture.

- **2026-05-02**: Merged `upstream/dev` (128 commits, v1.14.30–v1.14.31) into `dev`. Fixed conflicts in `vite.config.ts` (kept our defineConfig wrapper + added Sentry plugin), `ui.ts` (adopted upstream arch + preserved our CSP hashing for embedded path), `sidebar-items.tsx` (updated `workspaceKey` → `pathKey` import). Re-deleted `deploy.yml` and `publish.yml`.

---

## Commit: 5c9dfcdbb6 — fix(app): prevent side panel terminal creation from stealing bottom panel active terminal

**Date:** 2026-05-29

### What It Does

Fixes terminal sync bug: creating a terminal in the side panel (review page) was hijacking the bottom terminal panel's active terminal. Both panels share the same `useTerminal()` context — `terminal.new()` sets `store.active` globally, so the bottom panel's `Tabs` value switched to the new terminal, which was then filtered out of its `all()` list → broken state.

Fix: save/restore `terminal.active()` around `terminal.new()` call in the side panel. Bottom panel's active terminal stays unchanged.

### Files Changed
```
packages/app/src/pages/session/session-side-panel.tsx  (2 lines added)
```

---

## Commit: 7b424db9c — fix: add missing pathKey import in ProjectIcon isWorking memo

**Date:** 2026-05-16

### What It Does

Post-merge fix: upstream's refactored `sidebar-items.tsx` moved `pathKey` into the `ProjectIcon` component's memo closure, but the import was lost during conflict resolution. `pathKey` is used in `workspaceKey(pathKey(projectDir))` to look up project state. Without it, the app crashed at runtime with `pathKey is not defined`.

### Files Changed
```
packages/app/src/pages/layout/sidebar-items.tsx  (import added)
```

---

## Commit: 201de6413 — fix: replace TooltipKeybind with DropdownMenu for + button (terminal tabs), use InstanceState in prompt-template handler

**Date:** 2026-05-16

### What It Does

Two post-merge fixes in one commit:

- **DropdownMenu restored for + button** — Upstream's `session-side-panel.tsx` had a single-action `TooltipKeybind`/`IconButton` for the `+` button (just opens file picker). Our fork's terminal tabs feature requires a `DropdownMenu` with "Open File" and "New Terminal" options. The merge took upstream's version, losing our DropdownMenu. Restored it.

- **InstanceState in prompt-template handler** — Our old Hono handler used `Instance.worktree` (a static global) to get the project worktree path. Upstream's Effect HttpApi handlers use `InstanceState.context` for per-request context (scoped dependency injection). Migrated our prompt-template handler from the old pattern to the new one: `InstanceState.context` → `Effect.map(InstanceState.context, ...)` to get `worktree` per-request.

### Files Changed
```
packages/app/src/pages/session/session-side-panel.tsx                    (DropdownMenu restored)
packages/opencode/src/server/routes/instance/httpapi/handlers/prompt-template.ts  (InstanceState.context)
```

---

## Commit: ecc5b5843 — feat: terminal tabs in review/side panel

**Date:** 2026-05-02

### What It Does

Allows terminals to be opened as tabs in the side/review panel, alongside file tabs. The `+` button in the side panel tab bar becomes a dropdown with "Open File" and "New Terminal" options.

### Features

- **`terminal://` tab prefix** — Terminal tabs use `terminal://<pty-id>` as their identity in the tab system, parallel to `file://` for file tabs. Helpers `isTerminalTab()`, `ptyIdFromTab()`, `terminalTab()` added.
  - File: `packages/app/src/components/session/session-sortable-tab.tsx`

- **`+` dropdown** — The `+` button in the side panel tab bar now shows a `DropdownMenu` with two items: "Open File" (opens file picker dialog) and "New Terminal" (creates a PTY and adds a `terminal://` tab).
  - File: `packages/app/src/pages/session/session-side-panel.tsx`

- **Terminal tab rendering** — When a `terminal://` tab is active, the `<Terminal>` component renders in the side panel content area, filling the space just like a file does. Terminal tab shows a terminal icon + terminal title.
  - File: `packages/app/src/pages/session/session-side-panel.tsx`, `packages/app/src/components/session/session-sortable-tab.tsx`

- **Terminal tab close** — Closing a terminal tab in the side panel kills the PTY (same as closing in the bottom panel).
  - File: `packages/app/src/pages/session/session-side-panel.tsx`

- **Tab system support** — `createSessionTabs()` in helpers.ts updated to include `terminal://` tabs in `openedTabs`, `activeTab`, and new `activeTerminalTab` memo. `closableTab` preserved.
  - File: `packages/app/src/pages/session/helpers.ts`

- **Drag overlay** — Drag overlay shows terminal icon + title for terminal tab drags, file icon for file tab drags.
  - File: `packages/app/src/pages/session/session-side-panel.tsx`

- **Escape key focus fix** — `onKeyDown` with `stopPropagation()` on the terminal wrapper div prevents Kobalte's `Tabs.Content` from stealing focus when the user presses Escape inside a side panel terminal.
  - File: `packages/app/src/pages/session/session-side-panel.tsx`

- **Auto-switch on new terminal** — `tabs().open(tab)` alone sets the new `terminal://` tab as active (via `nextSessionTabsForOpen` in layout.tsx:95-101). No separate `setActive` call needed — the redundant one caused reactivity collision.
  - File: `packages/app/src/pages/session/session-side-panel.tsx`

- **Auto-close dead terminal tabs** — Subscribes to `sdk.event.on("pty.exited")` (push-based) instead of watching `terminal.all()` (reactive effect). The reactive approach caused bounce-back to the review tab because `terminal.new()` → `terminal.all()` change → effect fires → collides with the open flow. The event subscription only fires when a PTY actually exits, so no collision.
  - File: `packages/app/src/pages/session/session-side-panel.tsx`

- **Commit: 1a1b26d96** — fix(app): prevent Escape from stealing focus in side panel terminal
- **Commit: f1f75c59b** — fix(app): side panel terminal auto-switch and auto-close (currently uncommitted fixes on top of this)
  - Removed redundant `tabs().setActive(tab)` — `tabs().open()` already sets active via `nextSessionTabsForOpen`
  - Replaced reactive auto-close effect with `sdk.event.on("pty.exited")` subscription to avoid reactivity collision

### Not Yet Implemented (Step 2)

- **Cross-panel drag** — Dragging terminal tabs between the bottom terminal panel and the side panel (move, not copy). Requires merging the two `DragDropProvider` contexts.

### Files Changed
```
packages/app/src/components/session/session-sortable-tab.tsx  (modified)
packages/app/src/components/session/index.ts                  (modified)
packages/app/src/pages/session/session-side-panel.tsx         (modified)
packages/app/src/pages/session/helpers.ts                      (modified)
packages/app/src/pages/session/terminal-panel.tsx              (modified)
```

---

## Commit: 613789cd0 — feat: add prompt templates with #-trigger, right-side manager, and per-instance overrides

**Date:** 2026-04-24 13:15:35 +0000

### What It Does

Adds a prompt-template system so users can save reusable prompt snippets and inject them with `#name` triggers.

### Features

- **Backend CRUD** — SQLite table + migration for prompt templates with `id`, `name`, `content`, `scope` (global/project), and timestamps. Full create/read/update/delete routes exposed via the instance HTTP API.
  - Files: `packages/opencode/migration/<timestamp>-prompt-templates/migration.sql`, `packages/opencode/src/prompt-template/index.ts`, `packages/opencode/src/prompt-template/prompt-template.sql.ts`
  - Schema registered in `packages/opencode/src/storage/schema.ts`
  - Routes mounted in `packages/opencode/src/server/routes/instance/index.ts` via `packages/opencode/src/server/routes/instance/prompt-template.ts`

- **Frontend provider** — `PromptTemplatesProvider` context fetches templates via SDK client on mount, makes them available app-wide.
  - File: `packages/app/src/context/prompt-template.tsx`

- **#-trigger popover** — Typing `#` in the prompt input opens a popover listing available templates. Click inserts a template pill.
  - File: `packages/app/src/components/prompt-input/slash-popover.tsx`

- **Template pills** — Inserted templates render as inline pills with dotted underline. Click-to-edit keeps `modifiedContent` preserved in DOM so edits aren't lost.
  - File: `packages/app/src/components/prompt-input.tsx`

- **Right-side drawer manager** — A slide-in panel for creating, editing, and deleting templates. Includes a scope selector (global vs project) on both create and edit forms.
  - Files: `packages/app/src/components/dialog-prompt-template-manager.tsx`, `packages/app/src/components/dialog-prompt-template-edit.tsx`
  - Opened from session header button in `packages/app/src/components/session/session-header.tsx`

- **Submit expansion** — On submit, `#name` references are expanded to full template content before sending to the AI model.
  - File: `packages/app/src/components/prompt-input/submit.ts`

- **History equality** — Prompt history diffing now accounts for prompt-template parts so edits to template content don't break history equality checks.
  - File: `packages/app/src/components/prompt-input/history.ts`

- **CSP fix** — Embedded UI now hashes the inline theme-preload `<script>` for `script-src`, fixing Content-Security-Policy violations in CLI builds.
  - File: `packages/opencode/src/server/routes/ui.ts`

- **SDK regenerated** — JavaScript SDK updated with prompt-template API types and client methods.
  - Files: `packages/sdk/js/src/v2/gen/sdk.gen.ts`, `packages/sdk/js/src/v2/gen/types.gen.ts`

- **Scope change support** — Templates can be moved between global and project scope; project-path is auto-nulled when switching to global, auto-set when switching to project.

- **Dead code removed, build artifact gitignored** — `packages/opencode/.gitignore` updated.

### Files Changed
```
packages/opencode/migration/<timestamp>-prompt-templates/migration.sql   (new)
packages/opencode/src/prompt-template/index.ts                           (new)
packages/opencode/src/prompt-template/prompt-template.sql.ts             (new)
packages/opencode/src/server/routes/instance/prompt-template.ts          (new)
packages/app/src/context/prompt-template.tsx                             (new)
packages/app/src/components/dialog-prompt-template-manager.tsx           (new)
packages/app/src/components/dialog-prompt-template-edit.tsx              (new)
packages/app/src/app.tsx                                                 (modified)
packages/app/src/components/prompt-input.tsx                             (modified)
packages/app/src/components/prompt-input/slash-popover.tsx               (modified)
packages/app/src/components/prompt-input/submit.ts                       (modified)
packages/app/src/components/prompt-input/history.ts                      (modified)
packages/app/src/components/session/session-header.tsx                   (modified)
packages/app/src/context/prompt.tsx                                      (modified)
packages/opencode/src/server/routes/instance/index.ts                    (modified)
packages/opencode/src/server/routes/ui.ts                                (modified)
packages/opencode/src/storage/schema.ts                                  (modified)
packages/opencode/.gitignore                                             (modified)
packages/sdk/js/src/v2/gen/sdk.gen.ts                                    (modified)
packages/sdk/js/src/v2/gen/types.gen.ts                                  (modified)
bun.lock                                                                  (modified)
```

---

## Commit: 9e0fee9e6 — fix(app): ship production web ui behavior in cli builds

**Date:** 2026-04-30 01:14:14 +0000

### What It Does

Fixes production Web UI behavior when embedded inside CLI builds.

### Features

- **Spinning border animation on project logo** — When a project is actively working, its sidebar avatar gets a spinning border animation (`animate-[spin_1.1s_linear_infinite]`) to indicate ongoing work.
  - **Where it runs**: This is in the **web UI code** (`packages/app/`) but gets shipped inside **CLI builds** via `opencode-web-ui.gen.ts` (the CLI embeds the built web UI and serves it on a local port). So it's visible on both.
  - **How it works**: The `ProjectIcon` component in `sidebar-items.tsx` computes `isWorking()` by calling `globalSync.child(directory)[0]` for each project directory and checking if any non-archived session has a `session_status` of `"busy"` or `"retry"`, or a pending assistant message without a `completed` timestamp.
  - **Why it may not show**: `isWorking()` depends on live `session_status` data from the SSE event stream (`globalSDK.event.start()` -> `eventSdk.global.event()` in `global-sdk.tsx`). If the backend is not sending `session.status` events, or the SSE stream isn't connected, `session_status` stays as the empty `{}` default (set in `child-store.ts:194`), so `isWorking()` always returns `false`. The bootstrap does an initial fetch via `sdk.session.status()` (bootstrap.ts:282) but after that it relies on the real-time SSE stream for updates.
  - **Bug**: The `animate-[spin_1.1s_linear_infinite]` keyframe was never defined in CSS, so the animation did nothing. Fixed in `ec684a2cf`.
  - File: `packages/app/src/pages/layout/sidebar-items.tsx`

- **Layout fixes** — Improved sidebar and layout behavior for production builds.
  - Files: `packages/app/src/pages/layout.tsx`, `packages/app/src/pages/layout/sidebar-items.tsx`

- **Vite config** — Build configuration adjusted for embedded production UI.
  - File: `packages/app/vite.config.ts`

- **Entry point** — Production entry adjustments.
  - File: `packages/app/src/entry.tsx`

- **AGENTS.md** — Documentation update.
  - File: `AGENTS.md`

### Files Changed
```
packages/app/src/pages/layout/sidebar-items.tsx  (modified)
packages/app/src/pages/layout.tsx                 (modified)
packages/app/src/entry.tsx                        (modified)
packages/app/vite.config.ts                       (modified)
AGENTS.md                                          (modified)
```

---

## Commit: ec684a2cf — fix(app): replace broken spin animation with conic-gradient border spinner on project logo

**Date:** 2026-05-03

### What It Does

Fixes the non-functional spinning border animation on the project logo in the sidebar. The original `animate-[spin_1.1s_linear_infinite]` did nothing because the keyframe was never defined. Replaces it with a conic-gradient border animation that hugs the rounded-rect logo shape.

### Features

- **Conic-gradient border spinner** — A `conic-gradient(from var(--border-angle), ...)` background masked to a 2px border ring via `mask-composite: exclude`. The bright arc sweeps around the logo's exact rounded-rect perimeter, hugging every corner.
  - File: `packages/app/src/index.css`

- **Glow effect** — A `::before` pseudo-element duplicates the gradient with `filter: blur(6px)` and `opacity: 0.45`, creating a soft glow that trails the arc.
  - File: `packages/app/src/index.css`

- **Theme-adaptive colors** — Uses `--border-selected` and `--icon-interactive-base` CSS variables. Light theme gets bright blue (`#034cff` / `rgba(3,76,255,0.99)`), dark theme gets light blue (`#9dbefe`), so the animation is visible on both.
  - File: `packages/app/src/index.css`

- **CSS @property animation** — `@property --border-angle` (top-level) enables smooth angle interpolation from `0deg` to `360deg`, which is how the conic-gradient rotates.
  - File: `packages/app/src/index.css`

- **ProjectIcon component** — Replaced the broken `<div class="... animate-[spin_1.1s_linear_infinite]" />` with `<div data-component="project-icon-working" class="pointer-events-none" />`.
  - File: `packages/app/src/pages/layout/sidebar-items.tsx`

### Files Changed
```
packages/app/src/index.css                        (modified)
packages/app/src/pages/layout/sidebar-items.tsx    (modified)
```

---

## Commit: 31b470c7c — fix(build): resolve broken @/storage import and guard release upload against missing auth

**Date:** 2026-04-30 (current)

### What It Does

Fixes the prod build script to work in single-platform mode and fixes a broken import path in the prompt-template module.

### Changes

- **Import fix** — `@/storage` changed to `@/storage/db` in prompt-template since no barrel file existed at `src/storage/index.ts`.
  - File: `packages/opencode/src/prompt-template/index.ts`

- **Build script fix** — Tracks built archive paths explicitly instead of using globs (which fail when only Linux targets are built and no `*.zip` exists). Skips GitHub release upload when `gh` is not authenticated.
  - File: `packages/opencode/script/build.ts`

### Files Changed
```
packages/opencode/src/prompt-template/index.ts  (modified)
packages/opencode/script/build.ts                (modified)
```

---

## Commit: f5d30182b — feat(app): prompt template manager as floating center dashboard + edit override dialog upgrade

**Date:** 2026-05-03

### What It Does

Replaces the right-side slide-in panel for prompt template management with a floating center popup that acts as a mini dashboard for prompts. Also upgrades the inline prompt override dialog to match the same size and features.

### Features

- **Floating center manager dialog** — Instead of sliding from the right edge (420px), the manager is now a centered popup (`max-w-7xl`, 92vw, 88vh) with proper size to read full prompts.
  - File: `packages/app/src/components/dialog-prompt-template-manager.tsx`

- **Two-column layout** — Left column (30%) shows the template list; right column (70%) shows the editor or preview. Single shared border, no gaps.
  - File: `packages/app/src/components/dialog-prompt-template-manager.tsx`

- **Edit / Preview toggle** — Header on the right column has an Edit|Preview toggle. Edit mode shows a full-height monospace textarea. Preview mode renders the prompt as markdown using `<Markdown>` from `@opencode-ai/ui/markdown`.
  - File: `packages/app/src/components/dialog-prompt-template-manager.tsx`, `packages/app/src/components/dialog-prompt-template-edit.tsx`

- **Markdown heading colors** — Scoped CSS overrides for `.prompt-template-preview` make h1-h6 different sizes and colors using `--markdown-heading` with progressive `color-mix` fading. Does not affect chat message markdown elsewhere.
  - File: `packages/app/src/components/dialog-prompt-template-manager.tsx`, `packages/app/src/components/dialog-prompt-template-edit.tsx`

- **Scope in header** — Project/Global scope selector moved to the right-column header instead of taking space in the editor area.
  - File: `packages/app/src/components/dialog-prompt-template-manager.tsx`

- **Click-to-select list** — Left column templates are clickable; selecting one loads it into the right editor. No inline edit forms in the list anymore.
  - File: `packages/app/src/components/dialog-prompt-template-manager.tsx`

- **Name + actions in footer** — Template name field (plain `<input>`), Save, and Delete buttons are in the right-column footer, giving the editor maximum vertical space.
  - File: `packages/app/src/components/dialog-prompt-template-manager.tsx`

- **Upgraded override dialog** — The prompt override dialog (opened from template pills in chat input) is now a big floating center popup (`max-w-6xl`, 85vw, 80vh) instead of the small constrained UI Dialog. Includes same Edit/Preview toggle and markdown preview with heading overrides.
  - File: `packages/app/src/components/dialog-prompt-template-edit.tsx`

### Files Changed

- `packages/app/src/components/dialog-prompt-template-manager.tsx` — Full rewrite (two-column dashboard layout)
- `packages/app/src/components/dialog-prompt-template-edit.tsx` — Rewrite (bigger dialog + edit/preview toggle)

---
## Workflows Removed (fork cleanup)

Removed all automated deployment workflows AND all issue/PR management workflows that relied on the upstream repo's secrets, infrastructure, and chat-bot triggers:

**Deployment workflows (auto-deployed things):**
- GitHub Releases / npm publish — `publish.yml`, `publish-github-action.yml`, `publish-vscode.yml`, `publish-python-sdk.yml`
- Docker images — `containers.yml`, `.github/publish-python-sdk.yml`
- SST cloud deploy — `deploy.yml`
- Beta branch sync — `beta.yml`
- Notifications — `notify-discord.yml`
- Extension sync — `sync-zed-extension.yml`
- Action auto-release — `release-github-action.yml`

**Issue/PR management workflows (chat-bot triggered):**
- AI triage on new issues — `triage.yml`
- AI duplicate + compliance check on new issues — `duplicate-issues.yml`
- AI code review via `/review` comment — `review.yml`
- AI agent via `/oc` comment — `opencode.yml`
- Auto-close stale PRs (60d) — `close-stale-prs.yml`
- Auto-close stale issues (daily) — `close-issues.yml`
- PR standards enforcement (title/issue/template) + auto-close — `pr-standards.yml`
- Auto-close non-compliant issues/PRs after 2h — `compliance-close.yml`
- Duplicate PR check + contributor label — `pr-management.yml`

---

## Husky Pre-Push Hook Removed

Removed `.husky/pre-push` which ran `bun typecheck` on every push. The hook failed in this fork because `bun typecheck` from repo root invokes turbo and bun can't execute `turbo.json` directly (`Bun cannot run json files`). Per `AGENTS.md`, typecheck must be run from package directories like `packages/opencode`, not from the root. The CI `typecheck.yml` workflow already covers this on push, making the local hook redundant. The `husky` dep in `package.json` and the `prepare` script stay (no-op for fork users).

The deployment scripts still exist in `script/` and `packages/containers/script/` but no CI triggers them. Only core CI/quality workflows remain: `test.yml`, `typecheck.yml`, `generate.yml`, `storybook.yml`, `nix-eval.yml`, `nix-hashes.yml`. `docs-update.yml` and `docs-locale-sync.yml` are gated to `sst/opencode` / disabled (`if: false`), so they no-op for the fork.
