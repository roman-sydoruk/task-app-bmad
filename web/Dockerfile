# ---- Stage 1: Vite build ----
FROM node:20.19-slim AS builder
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/tsconfig.json ./shared/
COPY web/package.json ./web/
COPY e2e/package.json ./e2e/
COPY shared/src ./shared/src
COPY web ./web
RUN npm ci
RUN npm run build -w shared
RUN cd web && npm run build

# ---- Stage 2: nginx runner ----
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner
COPY --from=builder /app/web/dist /usr/share/nginx/html
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ || exit 1
