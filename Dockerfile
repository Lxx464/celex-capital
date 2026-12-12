FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --include=dev
COPY . .
ARG VITE_SENTRY_DSN
ARG VITE_SENTRY_ENVIRONMENT
RUN npm run build

FROM nginx:alpine
RUN apk add --no-cache nodejs npm libcap

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY server ./server
COPY src/data/version.js ./src/data/version.js
COPY deploy/start.sh ./start.sh
RUN chmod +x start.sh

COPY --from=build /app/dist /usr/share/nginx/html/
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/security-headers.conf /etc/nginx/snippets/security-headers.conf

# Run unprivileged: nginx and the feedback server both run as `nginx`.
# setcap lets the non-root master still bind port 80 on runtimes that do not
# lower ip_unprivileged_port_start.
RUN setcap cap_net_bind_service=+ep "$(command -v nginx)" \
 && sed -i '/^user /d; s#^pid .*#pid /tmp/nginx.pid;#' /etc/nginx/nginx.conf \
 && chown -R nginx:nginx /var/cache/nginx /var/log/nginx /app

USER nginx
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
CMD ["/bin/sh", "/app/start.sh"]
