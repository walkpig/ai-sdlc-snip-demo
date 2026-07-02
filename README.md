# Snip — Tiny URL Shortener

One backend, two clients. Snip shortens URLs and tracks hit counts.
The backend exposes a small REST API; the Angular frontend and the Node CLI
both talk to that same API — no code is shared between them.

---

## Architecture

```
┌─────────────────────────────────────────┐
│            Snip backend                 │
│  Bun · server.js · in-memory Map        │
│  http://localhost:3000                  │
└──────────┬────────────────┬─────────────┘
           │  REST API      │  REST API
    ┌──────▼──────┐  ┌──────▼──────────┐
    │  Frontend   │  │      CLI        │
    │  Angular 19 │  │  Node.js ≥ 18   │
    │  SPA        │  │  zero npm deps  │
    └─────────────┘  └─────────────────┘
```

---

## API Contract

All endpoints on `http://localhost:3000` (override with `PORT` / `BASE_URL`).

| Method | Path | Body | Success | Error |
|--------|------|------|---------|-------|
| `POST` | `/api/links` | `{ "url": "https://…" }` | `201 { code, url, shortUrl, hits, createdAt }` | `400 { error }` — bad JSON or non-http(s) URL |
| `GET` | `/api/links` | — | `200` array of link objects (same shape) | — |
| `GET` | `/:code` | — | `302 Location: <original URL>` — increments `hits` | `404 { error }` — unknown code |

All routes return open CORS headers and respond to `OPTIONS` preflight.

---

## Repository Layout

This repo uses a **branch-per-layer** model. Each concern lives on its own
orphan branch (no shared history). The `main` branch you are reading now
contains only this file and the `.gitmodules` that stitches them together.

| Branch | Contents |
|--------|----------|
| `backend` | `server.js`, `package.json`, `README.md` |
| `frontend` | Angular 19 app (`src/`, `angular.json`, …) |
| `cli` | `cli.js`, shell wrappers, `package.json`, `README.md` |
| `main` | `README.md` + `.gitmodules` only |

The three branches are mounted here as git **submodules**:

```
snip-demo/          ← main branch (this repo)
├── .gitmodules
├── README.md
├── backend/        ← submodule @ branch backend
├── frontend/       ← submodule @ branch frontend
└── cli/            ← submodule @ branch cli
```

---

## Cloning

> **Always use `--recurse-submodules`.**
> A plain `git clone` checks out the superproject but leaves `backend/`,
> `frontend/`, and `cli/` as empty directories — the submodule commits are
> recorded but not yet fetched.

```sh
git clone --recurse-submodules \
  https://github.com/walkpig/ai-sdlc-snip-demo \
  snip-demo
cd snip-demo
```

If you already cloned without the flag, initialise after the fact:

```sh
git submodule update --init --recursive
```

---

## Running

### 1 — Backend (Bun ≥ 1)

```sh
cd backend
bun start          # or: bun run server.js

# Options (env vars):
#   PORT=3000
#   BASE_URL=https://your-domain.com
#   PUBLIC_DIR=../frontend/dist/snip-frontend/browser
```

### 2 — Frontend (Node ≥ 18 / Angular CLI)

```sh
cd frontend
npm install        # first time only
npx ng serve       # dev server → http://localhost:4200

# Production build:
npx ng build       # output: dist/snip-frontend/browser/
```

Point the backend at the build output with `PUBLIC_DIR`:

```sh
cd backend
PUBLIC_DIR=../frontend/dist/snip-frontend/browser bun start
```

### 3 — CLI (Node ≥ 18, zero npm deps)

```sh
cd cli
node cli.js add https://example.com/some/long/path
node cli.js ls
node cli.js open <code>

# Make `snip` available system-wide:
npm link
snip add https://example.com
```

Override the backend URL:

```sh
SNIP_API=https://your-domain.com snip ls
```

---

## Update Workflow

Each submodule is a full git repository. The superproject (`main`) records a
specific **commit SHA** for each one — it does not auto-follow the branch tip.

### Publishing a change in a submodule

```sh
# 1. Work inside the submodule folder
cd backend
# … make changes …
git add .
git commit -m "feat: add rate limiting"
git push            # pushes to origin/backend

# 2. Bump the pointer in the superproject
cd ..
git submodule update --remote backend   # advances pointer to latest branch tip
git add backend
git commit -m "chore: bump backend to latest"
git push
```

To advance **all** submodules at once:

```sh
git submodule update --remote
git add .
git commit -m "chore: bump all submodules"
git push
```

### Checking submodule status

```sh
git submodule status          # shows SHA + branch for each submodule
git submodule foreach git log --oneline -3   # recent commits in each
```
