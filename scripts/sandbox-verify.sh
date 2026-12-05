#!/bin/sh
# Verify one commit from a clean machine: a Docker Cloud Sandbox (shell kit), a CI runner, or your laptop.
# Clones the repo, builds the Dockerfile (its builder stage runs `npm run verify`), then smoke-tests the
# production container. Needs only git, docker and curl.
#
#   sh scripts/sandbox-verify.sh [REF] [REPO_URL]
#   REF defaults to main; it may be a branch, tag or full commit SHA.
set -eu

REF="${1:-main}"
REPO="${2:-https://github.com/steveanh2203/atlaslogo.git}"
DIR="${TMPDIR:-/tmp}/atlaslogo-verify-$$"
TAG="atlaslogo:verify-$$"
NAME="atlaslogo-smoke-$$"

cleanup() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  rm -rf "$DIR"
}
trap cleanup EXIT

echo "==> Cloning $REPO at $REF"
git init -q "$DIR"
git -C "$DIR" remote add origin "$REPO"
git -C "$DIR" fetch -q --depth 1 origin "$REF"
git -C "$DIR" checkout -q FETCH_HEAD
git -C "$DIR" log --oneline -1

echo "==> Building the image (the builder stage runs npm run verify)"
docker build --progress=plain --target production -t "$TAG" "$DIR"

echo "==> Smoke-testing the production container"
docker run -d --name "$NAME" -p 18080:8080 "$TAG" >/dev/null
for _ in 1 2 3 4 5 6 7 8 9 10; do
  curl -fsS http://127.0.0.1:18080/api/health >/dev/null 2>&1 && break
  sleep 1
done
curl -fsS http://127.0.0.1:18080/api/health
echo
curl -fsS "http://127.0.0.1:18080/api/match?q=SQ%20*BLUE%20BOTTLE%20COFFEE&region=us" | grep -q "blue-bottle"
curl -fsS -o /dev/null http://127.0.0.1:18080/logos

echo "==> OK: $(git -C "$DIR" rev-parse --short HEAD) verified in a clean Docker build"
