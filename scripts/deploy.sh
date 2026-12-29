#!/bin/zsh
# Interactive, approval-gated deploy script for PPL Fitness.
# Runs checks, checks for pending Drizzle migrations, lets you review & approve
# the exact changes, then commits (if needed) and pushes to origin/main
# (which triggers Vercel production deployment).
#
# Usage:
#   ./scripts/deploy.sh                     # interactive review & deploy
#   ./scripts/deploy.sh -m "Fix videos"     # pre-fill commit message
#   ./scripts/deploy.sh --dry-run           # preview only, no commit/push/deploy
#   ./scripts/deploy.sh --vercel            # also run `vercel --prod` after push
#
# Optional env:
#   DEPLOY_HEALTH_URL=https://your-app.vercel.app   # smoke-test /api/health after push

set -euo pipefail
cd "${0:A:h}/.."

DRY_RUN=0
USE_VERCEL=0
COMMIT_MSG=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1; shift ;;
    --vercel) USE_VERCEL=1; shift ;;
    -m|--message)
      [[ $# -ge 2 ]] || { echo "Error: $1 requires a commit message."; exit 1; }
      COMMIT_MSG="$2"
      shift 2
      ;;
    -h|--help)
      sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Unknown option: $1 (try --help)"
      exit 1
      ;;
  esac
done

confirm() {
  local prompt="$1"
  local reply=""
  read -r "reply?${prompt} [y/N] "
  [[ "$reply" == [yY] || "$reply" == [yY][eE][sS] ]]
}

# 1. Verify branch and remote state
branch="$(git branch --show-current)"
if [[ "$branch" != "main" ]]; then
  echo "Aborted: you are on branch '$branch'. Switch to 'main' before deploying."
  exit 1
fi

echo "==> Checking remote status..."
git fetch origin main --quiet 2>/dev/null || echo "Warning: could not fetch origin/main (continuing with local ref)."

if git rev-parse --verify origin/main >/dev/null 2>&1; then
  behind=$(git rev-list --count HEAD..origin/main)
  if (( behind > 0 )); then
    echo "Aborted: local 'main' is behind origin/main by $behind commit(s). Pull/rebase first."
    exit 1
  fi
fi

dirty="$(git status --short)"
staged="$(git diff --cached --name-only)"
unpushed="$(git log origin/main..HEAD --oneline 2>/dev/null || true)"

if [[ -z "$dirty" && -z "$unpushed" ]]; then
  echo "Nothing to deploy: working tree is clean and 'main' matches origin/main."
  exit 0
fi

# 2. Show what would be deployed
echo ""
echo "=== Changes to review ==="
if [[ -n "$dirty" ]]; then
  echo "Uncommitted changes:"
  git status --short
  echo ""
  echo "Diff summary:"
  git diff --stat
  if [[ -n "$staged" ]]; then
    echo ""
    echo "Already staged:"
    git diff --cached --stat
  fi
fi

if [[ -n "$unpushed" ]]; then
  echo ""
  echo "Unpushed commits on main:"
  echo "$unpushed"
fi
echo "========================="
echo ""

# 3. Safety check for potential secret files (ignore .env.example)
suspect="$(echo "$dirty" | grep -E '(^|[ /])\.env(\.|$)|\.pem$|\.key$' | grep -vE '\.env\.example$' || true)"
if [[ -n "$suspect" ]]; then
  echo "Aborted: detected a potential secret/env file in git status:"
  echo "$suspect"
  exit 1
fi

# 4. Run quality gates before committing or pushing
echo "==> Running checks (lint, typecheck, tests)..."
if [[ -n "${TEST_DATABASE_URL:-}" ]]; then
  npm run check
else
  npm run lint
  npm run typecheck
  npx vitest run tests/unit
  echo "Note: TEST_DATABASE_URL is not set, so DB integration tests were skipped (CI will still run them)."
fi

# 5. Check for Drizzle migrations in this release
migrations=""
if [[ -n "$unpushed" ]]; then
  migrations+="$(git diff --name-only origin/main..HEAD -- drizzle/ || true)"$'\n'
fi
if [[ -n "$dirty" ]]; then
  migrations+="$(git ls-files --others --modified --exclude-standard -- drizzle/ || true)"$'\n'
fi
migrations="$(echo "$migrations" | sed '/^$/d' | sort -u)"

if [[ -n "$migrations" ]]; then
  echo ""
  echo "⚠️  Database migration files changed in this release:"
  echo "$migrations" | sed 's/^/  - /'
  echo "Vercel does NOT run migrations automatically."
  if (( DRY_RUN == 1 )); then
    echo "(dry-run) Would prompt to run or confirm production migration."
  elif confirm "Run 'npm run db:migrate' against production now?"; then
    local_db=""
    read -rs "local_db?Production DIRECT Postgres URL (hidden): "
    echo ""
    [[ -n "$local_db" ]] || { echo "Aborted: empty URL."; exit 1; }
    DATABASE_URL="$local_db" npm run db:migrate
    unset local_db
  else
    confirm "Have you ALREADY applied these migrations to production?" || {
      echo "Aborted: apply migrations before deploying."
      exit 1
    }
  fi
fi

# 6. Dry-run stops here
if (( DRY_RUN == 1 )); then
  echo ""
  echo "Dry run passed. Re-run without --dry-run to commit (if needed) and deploy."
  exit 0
fi

# 7. Stage & commit uncommitted changes (only with explicit approval)
if [[ -n "$dirty" ]]; then
  echo ""
  if [[ -n "$staged" ]]; then
    echo "You have already-staged changes."
    read -r "stage_mode?Commit [s]taged only, [a]ll changes, or [n]cancel? "
  else
    read -r "stage_mode?Stage and commit [a]ll listed changes, or [n]cancel? "
  fi

  case "$stage_mode" in
    [aA])
      git add -A
      ;;
    [sS])
      [[ -n "$staged" ]] || { echo "Aborted: nothing is staged."; exit 1; }
      ;;
    *)
      echo "Aborted before committing."
      exit 1
      ;;
  esac

  echo ""
  echo "Files staged for commit:"
  git diff --cached --name-status
  echo ""

  if [[ -z "$COMMIT_MSG" ]]; then
    read -r "COMMIT_MSG?Commit message: "
  fi
  [[ -n "${COMMIT_MSG// /}" ]] || { echo "Aborted: commit message cannot be empty."; exit 1; }

  confirm "Create commit \"$COMMIT_MSG\"?" || { echo "Aborted before committing."; exit 1; }
  git commit -m "$COMMIT_MSG"
fi

# 8. Final production deploy approval
echo ""
echo "=== Ready to deploy ==="
git log origin/main..HEAD --oneline
echo "Target: origin/main (triggers Vercel production deployment)"
if (( USE_VERCEL == 1 )); then
  echo "Extra:  will also run 'vercel --prod'"
fi
echo "======================="
echo ""

confirm "Approve and deploy these changes to production?" || {
  echo "Deploy cancelled. Any commit you created remains local on 'main'."
  exit 1
}

echo "==> Pushing to origin/main..."
git push origin main

if (( USE_VERCEL == 1 )); then
  command -v vercel >/dev/null 2>&1 || { echo "Error: vercel CLI not found."; exit 1; }
  echo "==> Deploying directly with Vercel CLI..."
  vercel --prod
fi

# 9. Optional post-deploy info / smoke test
if [[ -n "${DEPLOY_HEALTH_URL:-}" ]]; then
  url="${DEPLOY_HEALTH_URL%/}/api/health"
  echo "==> Checking $url ..."
  for attempt in 1 2 3 4 5 6; do
    if body="$(curl -fsS --max-time 5 "$url" 2>/dev/null)"; then
      echo "Health check OK: $body"
      break
    fi
    if (( attempt == 6 )); then
      echo "Warning: health check did not return 200 yet. Check Vercel deployment status."
    fi
    sleep 10
  done
fi

echo ""
echo "✓ Approved changes pushed to origin/main."
if command -v gh >/dev/null 2>&1; then
  echo "  Watch CI: gh run watch"
fi
