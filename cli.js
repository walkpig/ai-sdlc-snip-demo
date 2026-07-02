#!/usr/bin/env node
'use strict';

// ── deps (Node built-ins only, zero npm deps) ──────────────────────────────
const http  = require('http');
const https = require('https');
const { spawn } = require('child_process');

// ── config ─────────────────────────────────────────────────────────────────
const BASE = (process.env.SNIP_API || 'http://localhost:3000').replace(/\/$/, '');
const [, , cmd, ...rest] = process.argv;

// ── helpers ─────────────────────────────────────────────────────────────────

/** Print msg to stderr and exit 1. */
function die(msg) {
  process.stderr.write(msg + '\n');
  process.exit(1);
}

/**
 * GET <urlStr> without following redirects (equivalent to fetch redirect:'manual').
 * Using http/https directly because Node.js fetch returns an opaque redirect
 * response that hides the Location header in redirect:'manual' mode.
 * @returns {Promise<{status:number, location:string|undefined}>}
 */
function getNoFollow(urlStr) {
  return new Promise((resolve, reject) => {
    const mod = urlStr.startsWith('https://') ? https : http;
    const req = mod.get(urlStr, { headers: { 'User-Agent': 'snip-cli/1.0' } }, (res) => {
      res.resume(); // discard body — we only need the headers
      resolve({ status: res.statusCode, location: res.headers.location });
    });
    req.on('error', reject);
  });
}

/** Open <url> in the default OS browser (fire-and-forget). */
function openBrowser(url) {
  let child;
  if (process.platform === 'win32') {
    // 'start' is a cmd.exe built-in; pass '' as the window title to avoid
    // treating the URL as the title when it starts with a flag character
    child = spawn('cmd', ['/c', 'start', '', url], {
      detached: true, stdio: 'ignore', windowsHide: true,
    });
  } else if (process.platform === 'darwin') {
    child = spawn('open', [url], { detached: true, stdio: 'ignore' });
  } else {
    child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
  }
  child.unref();
}

// ── commands ────────────────────────────────────────────────────────────────

async function cmdAdd([url]) {
  if (!url) die('Usage: snip add <url>');

  let res;
  try {
    res = await fetch(`${BASE}/api/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch (e) {
    die(`Backend unreachable: ${e.cause?.message ?? e.message}`);
  }

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const j = await res.json(); if (j.error) msg = j.error; } catch {}
    die(msg);
  }

  const link = await res.json();
  process.stdout.write(link.shortUrl + '\n');
}

async function cmdLs() {
  let res;
  try {
    res = await fetch(`${BASE}/api/links`);
  } catch (e) {
    die(`Backend unreachable: ${e.cause?.message ?? e.message}`);
  }

  if (!res.ok) die(`HTTP ${res.status}`);

  const links = await res.json();
  if (links.length === 0) { console.log('No links yet.'); return; }

  // Dynamic column widths
  const codeW = Math.max(4, ...links.map((l) => l.code.length));
  const hitsW = Math.max(4, ...links.map((l) => String(l.hits).length));

  const row = (code, hits, url) =>
    `${String(code).padEnd(codeW)}  ${String(hits).padStart(hitsW)}  ${url}`;

  console.log(row('CODE', 'HITS', 'URL'));
  console.log('-'.repeat(codeW) + '  ' + '-'.repeat(hitsW) + '  ' + '-'.repeat(48));
  for (const l of links) console.log(row(l.code, l.hits, l.url));
}

async function cmdOpen([code]) {
  if (!code) die('Usage: snip open <code>');

  let r;
  try {
    r = await getNoFollow(`${BASE}/${code}`);
  } catch (e) {
    die(`Backend unreachable: ${e.message}`);
  }

  if (r.status === 404) die(`Unknown code: ${code}`);
  if (!r.location)      die(`Unexpected response: HTTP ${r.status}`);

  try { openBrowser(r.location); } catch (e) { die(`Cannot open browser: ${e.message}`); }
  console.log(`Opening: ${r.location}`);
}

function cmdHelp() {
  console.log(
    'Usage:\n' +
    '  snip add <url>    Shorten a URL and print the short link\n' +
    '  snip ls           List all short links\n' +
    '  snip open <code>  Open a short link in your browser\n' +
    '  snip help         Show this help\n' +
    '\nConfig:\n' +
    '  SNIP_API  Backend base URL (default: http://localhost:3000)',
  );
}

// ── dispatch ────────────────────────────────────────────────────────────────

async function main() {
  switch (cmd) {
    case 'add':     return cmdAdd(rest);
    case 'ls':      return cmdLs();
    case 'open':    return cmdOpen(rest);
    case 'help':
    case undefined: return cmdHelp();
    default:        die(`Unknown command: ${cmd}\nRun 'snip help' for usage.`);
  }
}

main().catch((e) => die(e.message));
