# Step 1: build the PWA (the kit, @beedywool/kit, comes from its GitHub release tarball: no git and
# no token)
FROM oven/bun:1.4-alpine AS web
WORKDIR /web
COPY web/package.json web/bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY web/ ./
RUN bun run build

# Step 2: static files only (no backend: the servers and their tokens stay on each phone)
FROM caddy:2-alpine
COPY --from=web /web/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
# vps-admin clones the repo with UMask=0077: give read rights back
RUN chmod -R a+rX /srv
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
