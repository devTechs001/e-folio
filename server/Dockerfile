# E-Folio backend — Express monolith.
# NOTE: Render deploys this app from source (render.yaml, pnpm install), so
# this image path is for local/container use. It must stay in sync with
# server/pnpm-lock.yaml — the single lockfile for this app (there is no
# npm/yarn lockfile; the previous `npm ci` + `COPY yarn.lock*` stages
# referenced lockfiles that do not exist and could never build).

FROM node:18-alpine AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@9 --activate

# Production dependencies only — the server has no build step.
FROM base AS deps
WORKDIR /app
COPY server/package.json server/pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile

# Runtime.
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY server/ ./
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD node healthcheck.js
USER node
CMD ["node", "server.js"]
