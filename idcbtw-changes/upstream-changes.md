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
# Find the merge base (last shared commit)
git merge-base dev upstream/dev

# Count commits behind upstream
git rev-list --count HEAD..upstream/dev

# Count commits we have that upstream doesn't
git rev-list --count upstream/dev..HEAD
```

## Step 3: Identify Missing Release Versions

```bash
# List all v1.14.x tags sorted newest-first
git tag -l 'v1.14.*' --sort=-v:refname

# Check which tags our branch already contains
for tag in v1.14.17 v1.14.18 v1.14.19 v1.14.20 v1.14.21 v1.14.22 v1.14.23 v1.14.24 v1.14.25 v1.14.26 v1.14.27 v1.14.28 v1.14.29 v1.14.30 v1.14.31; do
  git merge-base --is-ancestor $tag HEAD 2>/dev/null && echo "HAVE: $tag" || echo "MISSING: $tag"
done
```

## Step 4: List Our Fork-Only Commits

```bash
# Show what we added since diverging from upstream
git log --oneline $(git merge-base dev upstream/dev)..HEAD
```

These are the commits we must preserve. Read `idcbtw-changes/aptdnfapt-features.md` to understand what each feature does and which files it touches.

## Step 5: Find Overlapping Files

Files modified by BOTH our fork and upstream will need manual review.

```bash
# Files we changed since diverging
git diff $(git merge-base dev upstream/dev)..dev --stat --name-only | sort > /tmp/our-files.txt

# Files upstream changed since diverging
git diff $(git merge-base dev upstream/dev)..upstream/dev --stat --name-only | sort > /tmp/their-files.txt

# Overlap — files both sides modified
comm -12 /tmp/our-files.txt /tmp/their-files.txt
```

## Step 6: Dry-Run Merge for Conflicts

This simulates a merge without changing anything:

```bash
# For merging to latest upstream dev
git merge-tree --write-tree dev upstream/dev 2>&1

# For merging to a specific release tag (safer, more stable)
git merge-tree --write-tree dev v1.14.30 2>&1
git merge-tree --write-tree dev v1.14.31 2>&1
```

Look for lines starting with `CONFLICT`. There are two types:
- `CONFLICT (content)` — both sides edited the same lines
- `CONFLICT (modify/delete)` — we deleted a file upstream modified (or vice versa)

## Step 7: Review Each Overlapping File's Diff

For every file in the overlap list from Step 5, compare both sides:

```bash
# Our changes
git diff $(git merge-base dev upstream/dev)..dev -- <filepath>

# Upstream changes
git diff $(git merge-base dev upstream/dev)..upstream/dev -- <filepath>
```

For each file determine:
1. Do the changes touch the same lines/functions? → text conflict
2. Do they touch different sections? → likely auto-merge, but still verify
3. Does upstream's change logically break or regress something we fixed? → logical conflict (won't show in git, must read the code)

## Step 8: Verify No Logical Threats to Our Features

This is the most important step. Read `idcbtw-changes/aptdnfapt-features.md` to get the list of all files our features touch. Then for EACH of those files, check if upstream changed it:

```bash
# Check each feature file for upstream changes (0 lines = safe)
for file in <list from features.md>; do
  lines=$(git diff $(git merge-base dev upstream/dev)..upstream/dev -- "$file" 2>/dev/null | wc -l)
  echo "$lines $file"
done
```

For files with upstream changes, read BOTH versions and check:
- **Imports we depend on** — did upstream rename/remove an export we import?
- **Function signatures we call** — did upstream change parameters or return types?
- **Component structure we wrap** — did upstream restructure a provider/component we depend on?
- **Types we use** — did upstream change type definitions we reference?
- **Route mounting patterns** — did upstream change how routes are registered?
- **Schema patterns** — did upstream change how DB tables are registered?

Read the actual file content, not just diff stats:
```bash
git show dev:<filepath>          # our version
git show upstream/dev:<filepath>  # upstream version
```

## Step 9: Check for Upstream Bug Fixes We Should Adopt

While reviewing diffs, also look for bugs upstream fixed that we still have. Common examples:
- Inverted boolean logic (e.g. `provider_ready` returning `isLoading` instead of `!isLoading`)
- Memory leaks, crash fixes
- Type corrections

If upstream fixed a bug in a file we also modified, note it — we should accept their fix.

## Step 10: Categorize and Report

**THIS IS THE OUTPUT — present this to the user.** Do not make any changes to the repo.

For each conflict/overlap, categorize as:

| Category | Meaning | Example |
|----------|---------|---------|
| **Trivial** | Auto-merge or simple resolution | Lockfile, auto-generated files |
| **Code-level** | Different code in same file, but no feature impact | Import renames, formatting |
| **Feature regression** | Upstream overwrites/drops our fix | CSP fix removed in rewrite |
| **Import break** | Upstream removes/renames something we import | `workspaceKey` → `pathKey` |
| **Bug fix to adopt** | Upstream fixed a bug we still have | `provider_ready` inversion |

Report format for EACH finding:

```
FILE: <path>
TYPE: <category>
THREAT TO FEATURE: <yes/no + which feature>
DETAILS: <what happened>
ACTION: <what to do when merge happens>
```

Also report:
- Total commits behind upstream
- Missing release versions
- Any new upstream features worth noting
- Overall merge safety assessment (safe to merge / needs fixes first)

## Step 11: What to Do If User Decides to Merge

Reference checklist for the actual merge (not part of this audit):

1. Re-run `bun install` (resolves lockfile conflicts)
2. Re-run SDK generation: `./packages/sdk/js/script/build.ts`
3. Re-apply any feature regressions identified in Step 10
4. Update any broken imports (renames like `workspaceKey` → `pathKey`)
5. Re-delete any upstream CI files we intentionally removed (`.github/workflows/deploy.yml`, `publish.yml`, etc.)
6. Run `bun typecheck` from `packages/opencode`
7. Update `idcbtw-changes/aptdnfapt-features.md` if any feature was affected
