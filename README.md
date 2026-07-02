# snip-backend

Tiny URL shortener backend built with [Bun](https://bun.sh). Zero npm dependencies — just `server.js`.

## Quick start

```sh
bun start
# or
bun run server.js
```

## API

| Method | Path | Body / Response |
|--------|------|-----------------|
| `POST` | `/api/links` | `{ "url": "https://…" }` → `201 { code, url, shortUrl, hits, createdAt }` · `400` on invalid JSON or non-http(s) URL |
| `GET`  | `/api/links` | `200` array of all links (same shape) |
| `GET`  | `/:code`     | `302` redirect to original URL, incrementing `hits` · `404` if unknown |

All routes include open CORS headers and respond to `OPTIONS` preflight requests.

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Listening port |
| `BASE_URL` | `http://localhost:<PORT>` | Origin used in `shortUrl` values. Falls back to `https://$RAILWAY_PUBLIC_DOMAIN` when that env var is set. |
| `PUBLIC_DIR` | *(unset)* | When set, serve static files from this directory. `GET /` serves `index.html`; a matching file always wins over a same-named short code. |

## Details

- Codes are 6 random base-62 characters (`[A-Za-z0-9]`).
- `hits` starts at `0` and increments on every redirect.
- `createdAt` is an ISO 8601 timestamp.
- Links are stored in an in-memory `Map` — data resets on restart.

## Deploy on Railway

Railway injects `RAILWAY_PUBLIC_DOMAIN` automatically, so `shortUrl` values resolve correctly with no extra configuration.
