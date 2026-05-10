# Upstream Audit Workflow

Research-only guide for agents to check upstream changes against our fork and **report** conflicts, threats to our features, and what needs fixing if we merge. This does NOT perform the merge — it only gathers information and presents findings so the user can decide.

## Setup

Our remotes:
- `origin` → `https://github.com/sst/opencode` (same repo as upstream, old name)
- `upstream` → `https://github.com/anomalyco/opencode.git` (current upstream)
- Our default branch: `dev`

## Step 1: Fetch Latest Upstream

```bash
git fetch upstream --tags
```

## Step 2: Find How Far Behind We Are

```bash
git merge-base dev upstream/dev
git rev-list --count HEAD..upstream/dev
git rev-list --count upstream/dev..HEAD
```

## Step 3: Identify Missing Release Versions + Distance Table

```bash
git tag -l 'v1.14.*' --sort=-v:refname
for tag in $(git tag -l 'v1.14.*' --sort=v:refname | grep -v 'imagin'); do
  if git merge-base --is-ancestor "$tag" HEAD 2>/dev/null; then
    status="HAVE"; behind=0
  else
    status="MISSING"
    behind=$(git rev-list --count HEAD.."$tag" 2>/dev/null || echo "?")
  fi
  echo "$tag|$status|$behind"
done
```

## Step 4: List Our Fork-Only Commits

```bash
git log --oneline $(git merge-base dev upstream/dev)..HEAD
```

Read `idcbtw-changes/aptdnfapt-features.md` to understand what each feature does and which files it touches.

## Step 5: Find Overlapping Files

```bash
git diff $(git merge-base dev upstream/dev)..dev --stat --name-only | sort > /tmp/our-files.txt
git diff $(git merge-base dev upstream/dev)..upstream/dev --stat --name-only | sort > /tmp/their-files.txt
comm -12 /tmp/our-files.txt /tmp/their-files.txt
```

## Step 6: Dry-Run Merge for Conflicts

```bash
git merge-tree --write-tree dev upstream/dev 2>&1 | grep -E "CONFLICT|changed in both"
```

## Step 7: Check Each Feature File for Upstream Changes

```bash
for file in <list from features.md>; do
  lines=$(git diff $(git merge-base dev upstream/dev)..upstream/dev -- "$file" 2>/dev/null | wc -l)
  echo "$lines $file"
done
```

For files with upstream changes, read BOTH versions:
```bash
git show dev:<filepath>
git show upstream/dev:<filepath>
```

Check:
- **Route mounting** — did upstream remove/restructure how routes register? Our features mount via Hono in `instance/index.ts`, `ui.ts`, `global.ts`
- **Imports we depend on** — did upstream rename/remove exports?
- **Function signatures we call** — did upstream change params or returns?
- **Schema patterns** — did upstream change DB table registration?

## Step 8: Report — Answer These 5 Questions

**THIS IS THE OUTPUT — present this to the user. Do not make changes to the repo.**
Do NOT give file-by-file listing. Answer these 5 questions instead:

### Q1: What Happened?

Simple explanation of what upstream changed since our last merge. How many commits behind, what big structural changes happened (Hono removed? Effect HttpApi now? etc). Keep it 3-5 lines.

### Q2: Does It Hurt Our Features? How? What's the Fix?

Answer per feature:
- **Which feature is hurt** (prompt templates? terminal tabs? working indicator? CSP fix?)
- **How it breaks** — in simple words (e.g. "the Hono router our routes mount on is gone")
- **Fix** — what to do (e.g. "port prompt-template routes to Effect HttpApi group+handler pattern")
- No hard terms. Kill grammar. Use arrows → to explain flow.

### Q3: What New Features Did Upstream Add?

Bullet list of noticeable new things (v2 session routes, new middleware, etc). One line each. Only mention stuff that matters.

### Q4: Does Upstream Have a Replacement for Any of Our Features?

Check if upstream added their own version of something we built. E.g. we have CSP hashing → does upstream also have it now? If yes, we can drop ours and use theirs.

### Q5: Do Any of Our Features Need a Rewrite?

**Yes** or **No** per feature. If yes, explain what kind of rewrite in one line. Only call it a rewrite if the underlying system our code depends on was removed/changed.

### Also Include

- Total commits behind upstream
- Version-distance table (from our current tag to latest upstream)
- Overall merge safety: **safe to merge** or **needs fixes first**
- If not safe, list what must be done before merging (short checklist)

### How to Write the Report

- Be extremely concise. Sacrifice grammar for concision.
- Use ** ** and " " to highlight key parts.
- Mix paragraph, bullet, arrow-flow as needed. Don't only use 1. 2. 3. lists.
- Answer direct questions with **yes** or **no** first, then one line of explanation.
- Don't use "probably" — verify before reporting.
- Don't overwhelm. Keep it short and informative.
- Explain logic without nerd terms. Use → arrows for flow.

## Step 9: Merge Checklist (if user decides to merge)

1. Run `bun install` (resolves lockfile conflicts)
2. Run `./packages/sdk/js/script/build.ts` (regenerate SDK)
3. Apply feature fixes identified in Step 8
4. Re-delete upstream CI files we removed (.github/workflows/deploy.yml, etc.)
5. Run `bun typecheck` from `packages/opencode`
6. Update `idcbtw-changes/aptdnfapt-features.md`

# How to Conduct the Audit

After running commands in Steps 1-7, analyze the results and compile the 5-question report as described in Step 8. Present findings directly to the user — clean, concise, no file-by-file noise.
