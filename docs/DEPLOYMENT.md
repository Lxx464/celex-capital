# Deployment celexstrategy.com — Ist-Zustand

Stand: 2026-09-14

## 1. Server

- Host: `luca@192.168.178.101` (LAN), Hostname `server-linux`
- OS: Ubuntu 26.04 LTS, Kernel 7.0.0-31-generic
- Public IP dynamisch. Cloudflare-DDNS per Cron alle 5 Minuten:
  `/home/luca/.cloudflare-ddns/update-ddns.sh` (Credentials in `~/.cloudflare-ddns/credentials`).
  Cloudflare steht als Proxy vor dem Origin (`X-Forwarded-Proto`-Logik in der Config).
- Reverse-Proxy: **Nginx in Docker** (`nginx:alpine`, Container `sunshineelas-proxy`, `network_mode: host`).
  Kein Host-Nginx, kein Caddy, kein Traefik (Traefik läuft nur intern für Appwrite auf 9980/9981).
- Proxy-Config (alle Subdomains in einer Datei):
  `/home/luca/Dokumente/Docker/Sunshineelas Kreativwelt/nginx-proxy.conf`
  Mount: `./nginx-proxy.conf:/etc/nginx/conf.d/default.conf:ro`
- Zertifikate: `/home/luca/letsencrypt` → im Proxy-Container als `/letsencrypt:ro`

## 2. Prozess: Docker Compose

Ein gemeinsames Compose-File für mehrere Sites:
`/home/luca/Dokumente/Docker/Sunshineelas Kreativwelt/docker-compose.yml`

```yaml
services:
  celex-release:
    build:
      context: /home/luca/Dokumente/Docker/celex-release
      dockerfile: Dockerfile
    image: celex-release:latest
    container_name: celex-release
    restart: always
    ports:
      - "127.0.0.1:8082:80"
    networks:
      - sunshineelas-network

  proxy:
    image: nginx:alpine
    container_name: sunshineelas-proxy
    restart: always
    network_mode: host
    depends_on: [sunshineelas, celex-release, second-brain, second-brain-private]
    volumes:
      - ./nginx-proxy.conf:/etc/nginx/conf.d/default.conf:ro
      - /home/luca/letsencrypt:/letsencrypt:ro
    environment:
      - TZ=Europe/Berlin

networks:
  sunshineelas-network:
    driver: bridge
```

Im Container startet `start.sh` den Node-Server `node /app/server.js` (Port 3000, Feedback-/Stitch-API)
im Hintergrund und Nginx im Vordergrund. Der Container-Nginx (`nginx.conf` im Repo) serviert `dist/`,
proxied `/yf1/` und `/yf2/` zu Yahoo Finance und `/api/feedback` zu `127.0.0.1:3000`.

Kein PM2, kein systemd-Unit für die App. Nur `docker.service`.

## 3. Code auf den Server: `git push` + post-receive Hook

Remote `production` = Bare-Repo `/home/luca/repos/celex-release.git`. Push auf `main` löst den Hook aus.

`/home/luca/repos/celex-release.git/hooks/post-receive`

```bash
#!/bin/bash
WORK_TREE="/home/luca/Dokumente/Docker/celex-release"
GIT_DIR="/home/luca/repos/celex-release.git"
COMPOSE_FILE="/home/luca/Dokumente/Docker/Sunshineelas Kreativwelt/docker-compose.yml"

echo "--- Deploying celex-release ---"
git --work-tree="$WORK_TREE" --git-dir="$GIT_DIR" checkout -f
docker compose -f "$COMPOSE_FILE" up -d --build celex-release
echo "--- Done ---"
```

Kein Webhook, kein Cron-Pull, keine GitHub Action. `origin` (GitHub) ist nur Code-Remote, deployt nichts.

Deploy-Befehl lokal:

```bash
git push production main
```

## 4. Build nach Pull

Alles im `Dockerfile` (Multi-Stage), kein Build auf dem Host:

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --include=dev
COPY . .
RUN npm run build            # vite build -> /app/dist

FROM nginx:alpine
RUN apk add --no-cache nodejs npm
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.js start.sh ./
RUN chmod +x start.sh
COPY --from=build /app/dist /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["/bin/sh", "/app/start.sh"]
```

Restart = `docker compose -f "<COMPOSE_FILE>" up -d --build celex-release` (im Hook). Manuell auf dem Server derselbe Befehl.

Reboot: Cron `@reboot /home/luca/start.sh` fährt alle Compose-Stacks hoch.
Watchdog `*/5 * * * * /home/luca/scripts/docker-watchdog.sh` prüft nur Appwrite und Korkmaz,
**nicht** celex-release (`restart: always` deckt das ab).

## 5. Neue Subdomain anlegen

1. **DNS**: Cloudflare A-Record `sub.celexstrategy.com` → Server-IP, Proxy an.
   Record-ID ins `RECORDS=()`-Array in `~/.cloudflare-ddns/update-ddns.sh` eintragen
   (Format `zone_id:record_id:hostname`, Zone celexstrategy.com = `73cc5565e984ff4fd7250aecd326c585`).
   Sonst bricht DDNS bei IP-Wechsel.
2. **Container**: neuen Service in `docker-compose.yml` mit `ports: "127.0.0.1:80XX:80"` und
   `networks: sunshineelas-network`. Bei Bedarf Bare-Repo + post-receive Hook analog anlegen.
3. **SSL**: Certbot läuft als Docker-Image `certbot/certbot:latest`, Authenticator `standalone`, ECDSA,
   Volume `~/letsencrypt:/etc/letsencrypt`. Standalone braucht Port 80, also Proxy vorher stoppen:

   ```bash
   docker stop sunshineelas-proxy
   docker run --rm -it --net=host \
     -v /home/luca/letsencrypt:/etc/letsencrypt \
     certbot/certbot certonly --standalone -d sub.celexstrategy.com --key-type ecdsa
   docker start sunshineelas-proxy
   ```

   Kein Renewal-Timer und kein `certbot`-Binary auf dem Host. Renewal aktuell manuell. `renewal-hooks/` leer.
4. **Proxy-Block** in `nginx-proxy.conf` nach Vorlage (Muster `todo.celexstrategy.com`):

   ```nginx
   upstream sub-app { server 127.0.0.1:80XX; }

   server {
     listen 80;
     server_name sub.celexstrategy.com;
     if ($http_x_forwarded_proto = "http") { return 301 https://$server_name$request_uri; }
     location / {
       proxy_pass http://sub-app;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
     }
   }

   server {
     listen 443 ssl;
     http2 on;
     server_name sub.celexstrategy.com;
     ssl_certificate     /letsencrypt/live/sub.celexstrategy.com/fullchain.pem;
     ssl_certificate_key /letsencrypt/live/sub.celexstrategy.com/privkey.pem;
     ssl_protocols TLSv1.2 TLSv1.3;
     ssl_ciphers HIGH:!aNULL:!MD5;
     ssl_prefer_server_ciphers on;
     add_header Strict-Transport-Security "max-age=31536000" always;
     location / {
       proxy_pass http://sub-app;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
     }
   }
   ```

5. **Reload**:

   ```bash
   docker exec sunshineelas-proxy nginx -t && docker exec sunshineelas-proxy nginx -s reload
   ```

6. Catch-all blockt unbekannte Hosts (`return 444` auf 80, `ssl_reject_handshake on` auf 443).
   Ohne Proxy-Block ist eine Subdomain tot.

## 6. Node-Version und Port-Schema

- Node auf dem Host: v22.22.1 (nicht relevant, Build läuft im Container). Build-Image: `node:20-alpine`.
  Runtime: Alpine-`nodejs` aus `nginx:alpine` + `apk add nodejs`.
- Docker 29.6.1
- Port-Schema (Host-Loopback → Container 80, Proxy erreicht Dienste über `upstream`):

| Port      | Container                      | Domain                                                       |
|-----------|--------------------------------|--------------------------------------------------------------|
| 8081      | sunshineelas                   | sunshineelaskreativwelt.de                                   |
| 8082      | celex-release                  | celexstrategy.com, release.celexstrategy.com (301 → Haupt)   |
| 8083      | second-brain                   | todo.celexstrategy.com                                       |
| 8084      | korkmaz-web-1                  | korkmaz.celexstrategy.com                                    |
| 8085      | second-brain-private           | privatetodo.celexstrategy.com (bindet `0.0.0.0`, nicht loopback) |
| 8086      | korkmaz-webhook-1              | korkmaz.celexstrategy.com/hooks/…                            |
| 9090      | Cockpit (Host)                 | server.celexstrategy.com                                     |
| 9980/9981 | appwrite-traefik               | appwrite.celexstrategy.com                                   |
| 80/443    | sunshineelas-proxy (host net)  | alle                                                         |

Nächster freier Port: **8087**.

## Auffälligkeiten

- `celexstrategy.com` nutzt das Zertifikat von `todo.celexstrategy.com` (Kommentar "temporär").
  Funktioniert nur, weil Cloudflare davor TLS terminiert. Kein eigenes Zertifikat in `live/`.
- Der `celex-release`-Service hat kein `env_file`. Das Dockerfile kopiert `.env` nicht ins Runtime-Image.
  `server.js` läuft ohne SMTP-Variablen, `/api/feedback` antwortet mit 503.
- `/home/luca/celex-release/docker-compose.yml` ist ein Alt-Stack (`celex-proxy` auf 0.0.0.0:80/443, nicht laufend).
  `~/start.sh` ruft ihn bei `@reboot` noch auf. Möglicher Port-Konflikt mit dem host-net Proxy. Zeile entfernen.
- Zertifikats-Renewal: kein Timer, manuell.
