# syntax=docker/dockerfile:1.7

# ==============================================================================
# Stage 1: AI Agentic Cloud Sandbox (Node 22 + pnpm + Python 3.12 + Git)
# Used by Docker Cloud Sandbox, GitHub Codespaces (.devcontainer), and local CI
# ==============================================================================
FROM node:22-bookworm-slim AS sandbox

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip python3-venv git curl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable && corepack prepare pnpm@10.6.1 --activate

WORKDIR /workspace
ENV NODE_ENV=development

# ==============================================================================
# Stage 2: Full Verification & Web Builder
# ==============================================================================
FROM sandbox AS builder

COPY package.json pyproject.toml ./
COPY data ./data
COPY logos ./logos
COPY src ./src
COPY bin ./bin
COPY extra ./extra
COPY skills ./skills
COPY scripts ./scripts
COPY python ./python
COPY web/package.json web/pnpm-lock.yaml* ./web/

RUN pnpm --dir web install --frozen-lockfile || pnpm --dir web install
COPY web ./web

RUN npm run verify

# ==============================================================================
# Stage 3: Production Runtime Container (Storefront + /api/match Edge Server)
# Minimal, non-root, zero external runtime dependencies
# ==============================================================================
FROM node:22-alpine AS production

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

COPY --from=builder /workspace/package.json ./
COPY --from=builder /workspace/dist ./dist
COPY --from=builder /workspace/scripts/server.mjs ./scripts/server.mjs
COPY --from=builder /workspace/web/dist ./web/dist

USER node
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1

CMD ["node", "scripts/server.mjs"]
