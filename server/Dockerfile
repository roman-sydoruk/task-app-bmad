# ---- Stage 1: production deps (compile native addons for prod) ----
FROM node:20.19-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
COPY e2e/package.json ./e2e/
RUN npm ci --omit=dev

# ---- Stage 2: TypeScript build ----
FROM node:20.19-slim AS builder
WORKDIR /app
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/tsconfig.json ./shared/
COPY server/package.json server/tsconfig.json ./server/
COPY e2e/package.json ./e2e/
COPY shared/src ./shared/src
COPY server/src ./server/src
RUN npm ci
RUN npm run build -w shared
RUN npm run build -w server

# ---- Stage 3: runner (no dev deps, no source TS) ----
FROM node:20.19-slim AS runner
WORKDIR /app
COPY package.json ./
COPY server/package.json ./server/
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/shared ./shared
COPY --from=builder /app/shared/dist ./shared/dist
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/src/db/migrations ./server/dist/db/migrations
RUN mkdir -p /app/data && chown node:node /app/data
ENV DB_PATH=/app/data/tasks.db
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health',(r)=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
CMD ["node", "server/dist/index.js"]
