#!/bin/bash
# Claude Code cloud sessions only: start Docker so bin/visual can run.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
    exit 0
fi

# Anonymous Docker Hub pulls from shared cloud IPs are rate limited, so pull
# Docker Hub images through Google's mirror. The Playwright image comes from mcr.microsoft.com.
if [ ! -f /etc/docker/daemon.json ]; then
    mkdir -p /etc/docker
    echo '{"registry-mirrors":["https://mirror.gcr.io"]}' > /etc/docker/daemon.json
fi

if command -v dockerd >/dev/null 2>&1 && ! docker info >/dev/null 2>&1; then
    nohup dockerd >/tmp/dockerd.log 2>&1 &
    for _ in $(seq 1 30); do
        docker info >/dev/null 2>&1 && break
        sleep 1
    done
fi

if [ ! -d "$CLAUDE_PROJECT_DIR/node_modules/@playwright/test" ]; then
    (cd "$CLAUDE_PROJECT_DIR" && npm ci --no-audit --no-fund >/dev/null)
fi
