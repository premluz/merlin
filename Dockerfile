# Phase 29: one image runs the gateway (mcp-server), which also serves the built
# app, so the page, /data and /events share one origin on Fly.io.

FROM node:22.22.2-slim AS base
ENV CI=true
RUN corepack enable && corepack prepare pnpm@11.1.3 --activate
WORKDIR /repo

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile && pnpm --filter app build

FROM base AS runtime
COPY --from=build /repo/package.json /repo/pnpm-lock.yaml /repo/pnpm-workspace.yaml ./
COPY --from=build /repo/app/package.json app/
COPY --from=build /repo/mcp-server/package.json mcp-server/
RUN pnpm install --frozen-lockfile --prod
# The gateway imports contracts (and one engine helper) from app/src and reads scenes + universe from disk.
COPY --from=build /repo/app/src app/src
COPY --from=build /repo/app/scenes app/scenes
COPY --from=build /repo/app/universe app/universe
COPY --from=build /repo/app/dist app/dist
COPY --from=build /repo/mcp-server/src mcp-server/src
ENV NODE_ENV=production MERLIN_HOSTED=1 PORT=8080
EXPOSE 8080
CMD ["node", "mcp-server/src/server.ts"]
