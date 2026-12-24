/**
 * serve.ts — Tiny Node standard-library static file server for game/ on port 8080.
 * Content types: html, js, css, png, jpg, json, svg. 404 for missing. No traversal outside game/.
 * Resolves repo root from this file's location (import.meta.url).
 */

import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const REPO_ROOT = dirname(__filename);
const GAME_DIR = join(REPO_ROOT, 'game');

/** MIME type map for game/static file extensions. */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

/**
 * Responds with a 404 not-found.
 */
function notFound(res) {
  res.writeHead(404);
  res.end('Not found');
}

/**
 * Responds with a 403 forbidden (path-traversal guard).
 */
function forbidden(res) {
  res.writeHead(403);
  res.end('Forbidden');
}

const server = createServer((req, res) => {
  // Only GET method
  if (req.method !== 'GET') {
    res.writeHead(405);
    res.end('Method not allowed');
    return;
  }

  // Parse pathname from URL; default to '/'
  const parsedUrl = new URL(req.url || '/', 'http://localhost:8080');
  let pathname = parsedUrl.pathname;

  // Remove trailing slash for directory -> index.html
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  // Resolve the file path relative to game/ directory
  const filePath = join(GAME_DIR, pathname || 'index.html');

  // Security: ensure no directory traversal outside game/
  const normalized = join(GAME_DIR, pathname || 'index.html');
  if (normalized !== GAME_DIR && !normalized.startsWith(GAME_DIR + '/')) {
    forbidden(res);
    return;
  }

  // Stat the file
  let stat;
  try {
    stat = statSync(filePath);
  } catch {
    notFound(res);
    return;
  }

  // Directories are served as index.html if present
  if (stat.isDirectory()) {
    const indexPath = join(filePath, 'index.html');
    try {
      const indexStat = statSync(indexPath);
      if (!indexStat.isFile()) { notFound(res); return; }
    } catch {
      notFound(res);
      return;
    }
    try {
      const data = readFileSync(indexPath);
      const ext = extname(indexPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      notFound(res);
    }
    return;
  }

  // Read and send the file
  try {
    const data = readFileSync(filePath);
    const ext = extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': data.length,
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch {
    res.writeHead(500);
    res.end('Internal server error');
  }
});

server.listen(8080, () => {
  console.log('TIDELINE COURIER: serving game/ on http://localhost:8080');
});
