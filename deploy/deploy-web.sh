#!/usr/bin/env bash
# Runs ON THE SERVER (called by the deploy workflow): load the new web image, switch, health-check.
# Rolls back to the previous image if the new one doesn't become healthy.
# Usage: deploy-web.sh <tag>      (the image tarball is incoming/stakeforall-fe-<tag>.tar.gz)
set -euo pipefail
TAG="$1"
cd "$HOME/stakeforall-web"

docker load -i "incoming/stakeforall-fe-$TAG.tar.gz"
rm -f "incoming/stakeforall-fe-$TAG.tar.gz"

PREV=$(grep -s '^WEB_TAG=' .env | cut -d= -f2 || true)

if WEB_TAG="$TAG" docker compose up -d --wait --wait-timeout 120 web; then
  echo "WEB_TAG=$TAG" > .env
  echo "Deployed stakeforall-fe:$TAG"
  docker images stakeforall-fe --format '{{.Tag}}' | grep -vxE "$TAG|${PREV:-none}" | xargs -r -I{} docker rmi "stakeforall-fe:{}" || true
else
  echo "New web app is unhealthy; logs:" >&2
  docker compose logs --tail 50 web >&2 || true
  if [ -n "$PREV" ]; then
    echo "Rolling back to stakeforall-fe:$PREV" >&2
    WEB_TAG="$PREV" docker compose up -d web
  fi
  exit 1
fi
