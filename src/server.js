import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { log } from "./config.js";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

// Only this computer can open the preview.
export function serve(dir, port = 3000, host = "127.0.0.1") {
  const server = http.createServer((req, res) => {
    let urlPath;
    try {
      urlPath = decodeURIComponent(req.url.split("?")[0]);
    } catch {
      res.writeHead(400);
      return res.end("bad request");
    }
    if (urlPath.endsWith("/")) urlPath += "index.html";
    const file = path.normalize(path.join(dir, urlPath));
    if (file !== path.normalize(dir) && !file.startsWith(path.normalize(dir) + path.sep)) {
      res.writeHead(403);
      return res.end("forbidden");
    }
    fs.readFile(file, (err, buf) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        return fs.readFile(path.join(dir, "404.html"), (e, page) => res.end(e ? "404 — page not found" : page));
      }
      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      res.end(buf);
    });
  });
  server.listen(port, host, () => log(`wiki serving at http://localhost:${port}`));
  return server;
}
