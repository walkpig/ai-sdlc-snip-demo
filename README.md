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
| `bundle` | **Generated.** `server.js` + `cli.js` + `public/` (Angular build) + `Dockerfile` + `railway.json` |
| `main` | `README.md` + `.gitmodules` + `scripts/build-bundle.mjs` |

The four branches are mounted here as git **submodules**:

```
snip-demo/          ← main branch (this repo)
├── .gitmodules
├── README.md
├── scripts/
│   └── build-bundle.mjs
├── backend/        ← submodule @ branch backend
├── frontend/       ← submodule @ branch frontend
├── cli/            ← submodule @ branch cli
└── bundle/         ← submodule @ branch bundle (generated)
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

## Bundle (production build)

The `bundle` branch is a **generated artifact** — never edit it by hand.
Run `scripts/build-bundle.mjs` to (re-)assemble it:

```sh
# Build + commit locally (safe to run repeatedly — no-op when nothing changed)
node scripts/build-bundle.mjs

# Build + commit + push to origin
node scripts/build-bundle.mjs --push
```

What the script does, in order:

1. `git submodule update --init --remote backend frontend cli` — advances the three source sub-layers to their branch tips.
2. `npm install && npx ng build` in `frontend/` — builds the Angular SPA; fails loudly if `dist/…/browser/index.html` is missing.
3. Assembles `bundle/`: copies `server.js` and `cli.js` as-is, copies the Angular build output to `bundle/public/`, writes `.env` (`PUBLIC_DIR=./public`), `package.json` (`"start": "bun server.js"`, no `"type"` field), `Dockerfile`, `.dockerignore`, and `railway.json`.
4. Commits inside `bundle/` if and only if content changed (`git diff --cached` guard).
5. Bumps the submodule pointers in this superproject if and only if something changed.

Requires Node.js ≥ 18, Bun ≥ 1, and the Angular CLI available via `npx`.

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
