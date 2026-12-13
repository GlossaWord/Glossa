FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.0.0 --activate
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/backend/package.json packages/backend/
COPY packages/web/package.json packages/web/
RUN pnpm install --frozen-lockfile

COPY packages/backend packages/backend
RUN pnpm --filter @glossa/backend prisma:generate
RUN pnpm --filter @glossa/backend build

FROM base AS runtime
ENV NODE_ENV=production
COPY --chown=node:node --from=build /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/packages/backend/node_modules ./packages/backend/node_modules
COPY --chown=node:node --from=build /app/packages/backend/package.json ./packages/backend/
COPY --chown=node:node --from=build /app/packages/backend/tsconfig.json ./packages/backend/
COPY --chown=node:node --from=build /app/packages/backend/dist ./packages/backend/dist
COPY --chown=node:node --from=build /app/packages/backend/prisma ./packages/backend/prisma
COPY --chown=node:node --from=build /app/packages/backend/src/lessons/domain/lesson-splitter.ts ./packages/backend/src/lessons/domain/lesson-splitter.ts
RUN chown node:node /app /app/packages /app/packages/backend

WORKDIR /app/packages/backend
USER node
EXPOSE 3001
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/main.js"]
