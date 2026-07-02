import { resolve, sep } from "path";

const PORT = parseInt(process.env.PORT) || 3000;
const BASE_URL =
  process.env.BASE_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : `http://localhost:${PORT}`);
const PUBLIC_DIR = process.env.PUBLIC_DIR
  ? resolve(process.env.PUBLIC_DIR)
  : null;

const BASE62 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** @type {Map<string, {code:string,url:string,shortUrl:string,hits:number,createdAt:string}>} */
const links = new Map();

function generateCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += BASE62[Math.floor(Math.random() * 62)];
  }
  return code;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

async function tryStatic(pathname) {
  if (!PUBLIC_DIR) return null;
  const rel = pathname === "/" ? "index.html" : pathname.slice(1);
  const abs = resolve(PUBLIC_DIR, rel);
  // Path traversal guard – resolved path must stay inside PUBLIC_DIR
  if (abs !== PUBLIC_DIR && !abs.startsWith(PUBLIC_DIR + sep)) return null;
  const file = Bun.file(abs);
  if (await file.exists()) {
    return new Response(file, { headers: CORS_HEADERS });
  }
  return null;
}

const server = Bun.serve({
  port: PORT,

  async fetch(req) {
    const { pathname } = new URL(req.url);
    const method = req.method;

    // ── CORS preflight ────────────────────────────────────────────────────────
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // ── API routes (/api/links) ───────────────────────────────────────────────
    if (pathname === "/api/links") {
      if (method === "POST") {
        let body;
        try {
          body = await req.json();
        } catch {
          return json(400, { error: "Invalid JSON" });
        }

        const longUrl = body?.url;
        if (typeof longUrl !== "string" || !/^https?:\/\//i.test(longUrl)) {
          return json(400, { error: "url must be an http or https URL" });
        }

        // Guarantee uniqueness
        let code;
        do {
          code = generateCode();
        } while (links.has(code));

        const link = {
          code,
          url: longUrl,
          shortUrl: `${BASE_URL}/${code}`,
          hits: 0,
          createdAt: new Date().toISOString(),
        };
        links.set(code, link);
        return json(201, link);
      }

      if (method === "GET") {
        return json(200, [...links.values()]);
      }

      return json(405, { error: "Method not allowed" });
    }

    // ── GET: static files win over short codes ────────────────────────────────
    if (method === "GET") {
      const staticRes = await tryStatic(pathname);
      if (staticRes) return staticRes;

      // Short-code redirect
      const code = pathname.slice(1);
      if (code && links.has(code)) {
        const link = links.get(code);
        link.hits++;
        return new Response(null, {
          status: 302,
          headers: { ...CORS_HEADERS, Location: link.url },
        });
      }
    }

    return json(404, { error: "Not found" });
  },
});

console.log(`Snip backend running on port ${server.port}`);
console.log(`BASE_URL: ${BASE_URL}`);
if (PUBLIC_DIR) console.log(`Serving static files from: ${PUBLIC_DIR}`);
