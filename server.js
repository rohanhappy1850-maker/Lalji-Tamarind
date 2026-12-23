"use strict";

/*
 * Lalji Laxmidas Bhanushali — Tamarind website server (zero dependencies).
 * Serves the multi-page static site + JSON API + single-vendor admin panel.
 * Run: node server.js
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
const DB_FILE = path.join(ROOT, "data", "db.json");
const UPLOAD_DIR = path.join(ROOT, "images", "uploads");
const PORT = Number(process.env.PORT) || 8000;
const HOST = process.env.HOST || "127.0.0.1";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "lalji@123";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const COOKIE_NAME = "lalji_admin";
const PAGES = new Set(["index", "shop", "bulk-export", "about", "gallery", "contact", "admin"]);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogg": "video/ogg",
  ".txt": "text/plain; charset=utf-8",
  ".pdf": "application/pdf"
};

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function sha256(value) {
  return crypto.createHash("sha256").update(String(value)).digest();
}
const ADMIN_HASH = sha256(ADMIN_PASSWORD);

/* ---------------- database (data/db.json) ---------------- */

function readDb() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      social: parsed.social && typeof parsed.social === "object" && !Array.isArray(parsed.social) ? parsed.social : {}
    };
  } catch (err) {
    console.error("Could not read data/db.json:", err.message);
    return { categories: [], products: [], social: {} };
  }
}

function writeDb(db) {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, DB_FILE);
}

/* ---------------- sessions ---------------- */

const sessions = new Map(); // token -> expiry timestamp

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || "";
  header.split(";").forEach(function (part) {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  });
  return out;
}

function getSession(req) {
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token) return null;
  const expiry = sessions.get(token);
  if (!expiry) return null;
  if (expiry < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return token;
}

/* ---------------- helpers ---------------- */

function json(res, status, data, extraHeaders) {
  const body = JSON.stringify(data);
  res.writeHead(
    status,
    Object.assign(
      {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Length": Buffer.byteLength(body)
      },
      extraHeaders || {}
    )
  );
  res.end(body);
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  err.expose = true;
  return err;
}

function readJson(req, limit) {
  const max = limit || 100000;
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size > max) {
        reject(httpError(413, "Request bahut badi hai (limit " + Math.round(max / 1024) + " KB)."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", function () {
      if (!chunks.length) return resolve({});
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (value && typeof value === "object" && !Array.isArray(value)) resolve(value);
        else reject(httpError(400, "Invalid JSON body."));
      } catch (err) {
        reject(httpError(400, "Invalid JSON body."));
      }
    });
    req.on("error", function () {
      reject(httpError(400, "Request read error."));
    });
  });
}

function cleanText(value, max) {
  return String(value == null ? "" : value)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max || 300);
}

function cleanImage(value) {
  const s = String(value == null ? "" : value).trim();
  if (!s) return "";
  if (/^images\/[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(s) && s.indexOf("..") === -1) return s.slice(0, 300);
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s.slice(0, 500);
  return "";
}

function cleanMeta(value) {
  let list = [];
  if (Array.isArray(value)) list = value;
  else if (typeof value === "string") list = value.split(",");
  return list
    .map(function (item) {
      return cleanText(item, 40);
    })
    .filter(Boolean)
    .slice(0, 6);
}

function cleanPrice(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n * 100) / 100;
}

function slugify(text) {
  const s = String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return s || "category";
}

function detectImageExt(buf) {
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 6 && /^GIF8[79]a$/.test(buf.subarray(0, 6).toString("ascii"))) return "gif";
  if (
    buf.length > 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  )
    return "webp";
  return null;
}

/* ---------------- API ---------------- */

async function handleApi(req, res, pathname) {
  const method = req.method.toUpperCase();

  try {
    // Public data used by every page
    if (pathname === "/api/data" && method === "GET") {
      const db = readDb();
      return json(res, 200, { categories: db.categories, products: db.products, social: db.social });
    }

    if (pathname === "/api/admin/session" && method === "GET") {
      return json(res, 200, { authenticated: Boolean(getSession(req)) });
    }

    if (pathname === "/api/admin/login" && method === "POST") {
      const body = await readJson(req, 10000);
      const given = sha256(body.password == null ? "" : body.password);
      if (!crypto.timingSafeEqual(given, ADMIN_HASH)) {
        return json(res, 401, { error: "Galat password. Dobara try karein." });
      }
      const token = crypto.randomBytes(24).toString("hex");
      sessions.set(token, Date.now() + SESSION_TTL_MS);
      return json(res, 200, { ok: true }, {
        "Set-Cookie":
          COOKIE_NAME + "=" + token + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" + Math.floor(SESSION_TTL_MS / 1000)
      });
    }

    if (pathname === "/api/admin/logout" && method === "POST") {
      const token = getSession(req);
      if (token) sessions.delete(token);
      return json(res, 200, { ok: true }, {
        "Set-Cookie": COOKIE_NAME + "=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"
      });
    }

    if (pathname.startsWith("/api/admin/")) {
      const token = getSession(req);
      if (!token) return json(res, 401, { error: "Session expire ho gaya. Please dobara login karein." });
      // Sliding session: keep active admin logged in
      sessions.set(token, Date.now() + SESSION_TTL_MS);

      /* ----- categories ----- */
      if (pathname === "/api/admin/categories" && method === "POST") {
        const body = await readJson(req, 50000);
        const name = cleanText(body.name, 60);
        if (name.length < 2) throw httpError(400, "Category ka naam kam se kam 2 letters ka hona chahiye.");
        const label = cleanText(body.label, 60) || name;
        const db = readDb();
        if (db.categories.some(function (c) { return String(c.name).toLowerCase() === name.toLowerCase(); })) {
          throw httpError(409, "Is naam ki category pehle se maujood hai.");
        }
        let base = slugify(name);
        if (base === "all") base = "all-category";
        let id = base;
        let n = 2;
        while (db.categories.some(function (c) { return c.id === id; })) {
          id = base + "-" + n;
          n += 1;
        }
        const category = {
          id: id,
          name: name,
          label: label,
          desc: cleanText(body.desc, 200),
          image: cleanImage(body.image)
        };
        db.categories.push(category);
        writeDb(db);
        return json(res, 201, { category: category });
      }

      const catMatch = /^\/api\/admin\/categories\/([^/]+)$/.exec(pathname);
      if (catMatch) {
        const id = decodeURIComponent(catMatch[1]);
        const db = readDb();
        const catIndex = db.categories.findIndex(function (c) { return c.id === id; });
        if (catIndex === -1) throw httpError(404, "Category nahi mili.");

        if (method === "PUT") {
          const body = await readJson(req, 50000);
          const name = cleanText(body.name, 60);
          if (name.length < 2) throw httpError(400, "Category ka naam kam se kam 2 letters ka hona chahiye.");
          const duplicate = db.categories.some(function (c, i) {
            return i !== catIndex && String(c.name).toLowerCase() === name.toLowerCase();
          });
          if (duplicate) throw httpError(409, "Is naam ki doosri category pehle se hai.");
          const updated = Object.assign({}, db.categories[catIndex], {
            name: name,
            label: cleanText(body.label, 60) || name,
            desc: cleanText(body.desc, 200),
            image: cleanImage(body.image)
          });
          db.categories[catIndex] = updated;
          writeDb(db);
          return json(res, 200, { category: updated });
        }

        if (method === "DELETE") {
          const count = db.products.filter(function (p) { return p.cat === id; }).length;
          if (count > 0) {
            throw httpError(
              409,
              "Is category me " + count + " product" + (count > 1 ? "s" : "") +
                " hain. Pehle unhe delete karein ya doosri category me move karein."
            );
          }
          db.categories.splice(catIndex, 1);
          writeDb(db);
          return json(res, 200, { ok: true });
        }
        throw httpError(405, "Method not allowed.");
      }

      /* ----- products ----- */
      if (pathname === "/api/admin/products" && method === "POST") {
        const body = await readJson(req, 50000);
        const db = readDb();
        const data = validateProduct(body, db);
        const nextId = db.products.reduce(function (max, p) { return Math.max(max, Number(p.id) || 0); }, 0) + 1;
        const product = Object.assign({ id: nextId }, data);
        db.products.push(product);
        writeDb(db);
        return json(res, 201, { product: product });
      }

      const prodMatch = /^\/api\/admin\/products\/([^/]+)$/.exec(pathname);
      if (prodMatch) {
        const id = Number(prodMatch[1]);
        const db = readDb();
        const prodIndex = db.products.findIndex(function (p) { return Number(p.id) === id; });
        if (prodIndex === -1) throw httpError(404, "Product nahi mila.");

        if (method === "PUT") {
          const body = await readJson(req, 50000);
          const data = validateProduct(body, db);
          const updated = Object.assign({ id: id }, data);
          db.products[prodIndex] = updated;
          writeDb(db);
          return json(res, 200, { product: updated });
        }

        if (method === "DELETE") {
          db.products.splice(prodIndex, 1);
          writeDb(db);
          return json(res, 200, { ok: true });
        }
        throw httpError(405, "Method not allowed.");
      }

      /* ----- social links ("Connect With Us" section before footer) ----- */
      if (pathname === "/api/admin/social" && method === "PUT") {
        const body = await readJson(req, 50000);
        const db = readDb();
        db.social = cleanSocial(body);
        writeDb(db);
        return json(res, 200, { social: db.social });
      }

      /* ----- image upload (base64 JSON) ----- */
      if (pathname === "/api/admin/upload" && method === "POST") {
        const body = await readJson(req, 9 * 1024 * 1024);
        const match = /^data:image\/(png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(body.dataUrl || ""));
        if (!match) throw httpError(400, "Sirf PNG, JPG, WEBP ya GIF image upload karein.");
        const buf = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
        if (!buf.length) throw httpError(400, "Image file khali hai.");
        if (buf.length > 5 * 1024 * 1024) throw httpError(413, "Image 5 MB se chhoti honi chahiye.");
        const ext = detectImageExt(buf);
        if (!ext) throw httpError(400, "Image file valid nahi lag rahi.");
        const filename = "upload-" + Date.now() + "-" + crypto.randomBytes(3).toString("hex") + "." + ext;
        fs.writeFileSync(path.join(UPLOAD_DIR, filename), buf);
        return json(res, 201, { path: "images/uploads/" + filename });
      }

      throw httpError(404, "API route not found.");
    }

    throw httpError(404, "API route not found.");
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error("API error:", err);
    if (res.headersSent) return res.end();
    return json(res, status, {
      error: status >= 500 ? "Server error. Please try again." : err.message || "Request failed."
    });
  }
}

const SOCIAL_KEYS = ["instagram", "facebook", "youtube", "twitter"];

function cleanSocial(body) {
  const out = {};
  if (!body || typeof body !== "object" || Array.isArray(body)) return out;
  SOCIAL_KEYS.forEach(function (key) {
    const raw = body[key];
    if (!raw || typeof raw !== "object") return;
    const url = cleanText(raw.url, 300);
    const handle = cleanText(raw.handle, 60);
    if (!url) return;
    if (!/^https?:\/\/[^\s"'<>]+$/i.test(url)) {
      throw httpError(400, "Social profile link valid http(s) URL hona chahiye (" + key + ").");
    }
    out[key] = { url: url, handle: handle };
  });
  return out;
}

function validateProduct(body, db) {
  const name = cleanText(body.name, 120);
  if (name.length < 2) throw httpError(400, "Product ka naam required hai.");
  const cat = cleanText(body.cat, 60);
  if (!db.categories.some(function (c) { return c.id === cat; })) {
    throw httpError(400, "Sahi category select karein.");
  }
  const price = cleanPrice(body.price);
  if (Number.isNaN(price)) throw httpError(400, "Price ek valid number hona chahiye.");
  const mrp = cleanPrice(body.mrp);
  if (Number.isNaN(mrp)) throw httpError(400, "MRP ek valid number hona chahiye.");
  const img = cleanImage(body.img);
  if (!img) throw httpError(400, "Product image upload karein.");
  return {
    name: name,
    cat: cat,
    badge: cleanText(body.badge, 40),
    price: price,
    mrp: mrp,
    per: cleanText(body.per, 60),
    img: img,
    meta: cleanMeta(body.meta),
    desc: cleanText(body.desc, 1200)
  };
}

/* ---------------- static files ---------------- */

function notFound(res) {
  const body =
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    "<title>Page not found — Lalji Laxmidas Bhanushali</title><style>body{font-family:system-ui,sans-serif;background:#fff8ec;color:#431a08;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:20px}" +
    "h1{font-size:56px;margin:0 0 8px}a{display:inline-block;margin-top:14px;background:#431a08;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700}</style></head>" +
    '<body><div><h1>404</h1><p>Ye page nahi mila.</p><a href="/">← Back to home</a></div></body></html>';
  res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  res.end(body);
}

function serveStatic(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    return res.end("Method Not Allowed");
  }

  let rel = null;
  if (pathname === "/") rel = "index.html";
  else if (PAGES.has(pathname.slice(1))) rel = pathname.slice(1) + ".html";
  else if (/^\/[a-z0-9-]+\.html$/.test(pathname) && PAGES.has(pathname.slice(1, -5))) rel = pathname.slice(1);
  else if (pathname.startsWith("/assets/") || pathname.startsWith("/images/")) rel = pathname.slice(1);

  if (!rel || rel.indexOf("\0") !== -1) return notFound(res);

  const filePath = path.resolve(ROOT, rel);
  if (!filePath.startsWith(ROOT + path.sep)) return notFound(res);

  fs.stat(filePath, function (err, stat) {
    if (err || !stat.isFile()) return notFound(res);
    const ext = path.extname(filePath).toLowerCase();
    const cacheable =
      ext === ".jpg" || ext === ".jpeg" || ext === ".png" || ext === ".webp" || ext === ".gif" ||
      ext === ".svg" || ext === ".mp4" || ext === ".webm" || ext === ".ogg";
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": cacheable ? "public, max-age=86400" : "no-cache",
      "Accept-Ranges": "bytes"
    };

    // Byte-range support (required by Safari / iOS for video playback and seeking)
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
      if (m && (m[1] !== "" || m[2] !== "")) {
        let start;
        let end;
        if (m[1] === "") {
          const suffix = Number(m[2]);
          start = suffix > 0 ? Math.max(0, stat.size - suffix) : stat.size;
          end = stat.size - 1;
        } else {
          start = Number(m[1]);
          end = m[2] === "" ? stat.size - 1 : Math.min(Number(m[2]), stat.size - 1);
        }
        if (start > end || start >= stat.size) {
          res.writeHead(416, { "Content-Range": "bytes */" + stat.size });
          return res.end();
        }
        headers["Content-Range"] = "bytes " + start + "-" + end + "/" + stat.size;
        headers["Content-Length"] = end - start + 1;
        res.writeHead(206, headers);
        if (req.method === "HEAD") return res.end();
        fs.createReadStream(filePath, { start: start, end: end })
          .on("error", function () {
            res.destroy();
          })
          .pipe(res);
        return;
      }
    }

    headers["Content-Length"] = stat.size;
    res.writeHead(200, headers);
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(filePath)
      .on("error", function () {
        res.destroy();
      })
      .pipe(res);
  });
}

/* ---------------- server ---------------- */

const server = http.createServer(function (req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");

  let pathname;
  try {
    const url = new URL(req.url, "http://" + (req.headers.host || HOST));
    pathname = decodeURIComponent(url.pathname);
  } catch (err) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Bad request");
  }

  if (pathname === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }

  if (pathname.startsWith("/api/")) {
    handleApi(req, res, pathname).catch(function (err) {
      console.error("Unhandled API error:", err);
      if (!res.headersSent) json(res, 500, { error: "Server error." });
      else res.end();
    });
    return;
  }

  serveStatic(req, res, pathname);
});

server.listen(PORT, HOST, function () {
  console.log("Lalji Tamarind website:  http://" + HOST + ":" + PORT);
  console.log("Admin panel:            http://" + HOST + ":" + PORT + "/admin");
});
