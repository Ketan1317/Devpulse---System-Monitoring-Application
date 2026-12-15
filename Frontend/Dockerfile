# syntax=docker/dockerfile:1
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY index.html tsconfig*.json vite.config.ts ./
COPY public ./public
COPY src ./src
ARG VITE_BACKEND_URL
RUN test -n "$VITE_BACKEND_URL" || { echo "Set VITE_BACKEND_URL to the browser-facing API origin." >&2; exit 1; }; npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
ENV PORT=8080 NGINX_ENVSUBST_FILTER="^PORT$"
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
USER 101
HEALTHCHECK --interval=30s --timeout=4s --start-period=10s --retries=3 \
    CMD wget -q -T 3 -O /dev/null "http://127.0.0.1:$PORT/healthz" || exit 1
