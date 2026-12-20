/**
 * Publish service for the website dashboard (Cloudflare Workers, free plan).
 * Holds the GitHub token so customers never see it, checks passwords, enforces
 * media quotas and file types on the server, and commits changes to the repo.
 *
 * Settings (Cloudflare dashboard → Worker → Settings → Variables):
 *   GITHUB_TOKEN    (secret)  fine-grained token, this repo only, Contents: read & write
 *   REPO            e.g. "yourname/interior-sites"
 *   BRANCH          e.g. "main"
 *   ALLOWED_ORIGIN  e.g. "https://yourname.github.io"
 *   SESSION_SECRET  (secret)  any long random text
 *   TENANTS         (secret)  JSON: {"aaranya-demo":{"hash":"<sha256 of slug:password>","images":200,"videos":30,"mb":1024}}
 */
const SLUG = /^[a-z0-9][a-z0-9-]{1,48}$/;
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
const fails = new Map(); // simple per-instance brute-force brake

function cors(env, extra = {}) {
  return { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Vary": "Origin", ...extra };
}
const json = (env, body, status = 200) => new Response(JSON.stringify(body), { status, headers: cors(env, { "Content-Type": "application/json" }) });

async function makeToken(env, slug) { const exp = Date.now() + 8 * 3600e3; const p = slug + "." + exp; return p + "." + (await hmac(env.SESSION_SECRET, p)); }
async function readToken(env, t) {
  const m = String(t || "").match(/^([a-z0-9-]+)\.(\d+)\.([0-9a-f]{64})$/); if (!m) return null;
  if (+m[2] < Date.now()) return null;
  return same(await hmac(env.SESSION_SECRET, m[1] + "." + m[2]), m[3]) ? m[1] : null;
}

// ---- validation of what customers publish ----
const MEDIA_RE = (slug) => new RegExp("^media/" + slug + "/[A-Za-z0-9._-]{1,120}\\.(webp|jpe?g|png|avif|mp4|webm)$");
function magicOK(bytes, path) {
  const s = (a, b) => String.fromCharCode(...bytes.slice(a, b));
  if (/\.webp$/.test(path)) return s(0, 4) === "RIFF" && s(8, 12) === "WEBP";
  if (/\.jpe?g$/.test(path)) return bytes[0] === 0xff && bytes[1] === 0xd8;
  if (/\.png$/.test(path)) return s(1, 4) === "PNG";
  if (/\.avif$/.test(path)) return s(4, 8) === "ftyp";
  if (/\.mp4$/.test(path)) return s(4, 8) === "ftyp";
  if (/\.webm$/.test(path)) return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  return false;
}
function cleanSite(site, slug) {
  const allowed = ["business", "theme", "content", "images", "links", "lists", "sections", "menu", "media", "history", "updated"];
  if (!site || typeof site !== "object") throw new Error("Invalid data");
  const out = {};
  for (const k of allowed) if (k in site) out[k] = site[k];
  const str = (v, n) => typeof v === "string" && v.length <= n;
  for (const [k, v] of Object.entries(out.content || {})) if (!/^[\w./-]{1,120}$/.test(k) || !str(v, 5000)) throw new Error("Bad text " + k);
  for (const [k, v] of Object.entries(out.business || {})) if (!/^[a-z_]{1,40}$/.test(k) || !str(v, 500)) throw new Error("Bad business field " + k);
  for (const [k, v] of Object.entries(out.theme || {})) if (!/^[a-z_]{1,20}$/.test(k) || !(/^#[0-9a-fA-F]{3,8}$/.test(v) || /^[A-Za-z0-9 ]{2,40}$/.test(v))) throw new Error("Bad theme " + k);
  for (const v of Object.values(out.images || {})) for (const d of ["d", "t", "m"]) if (v[d] && !(MEDIA_RE(slug).test(v[d]) || /^assets\/images\/[\w.-]+\.webp$/.test(v[d]))) throw new Error("Bad image path");
  for (const v of Object.values(out.links || {})) if (!str(v, 500) || /^\s*(javascript|data|vbscript):/i.test(v)) throw new Error("Bad link");
  if (!Array.isArray(out.menu || [])) throw new Error("Bad menu");
  const size = JSON.stringify(out).length; if (size > 900000) throw new Error("Site data too large");
  return out;
}

// ---- GitHub ----
async function gh(env, path, init = {}) {
  const r = await fetch("https://api.github.com/repos/" + env.REPO + "/contents/" + path, {
    ...init, headers: { Authorization: "Bearer " + env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "User-Agent": "site-publisher", ...(init.headers || {}) } });
  return r;
}
async function shaOf(env, path) { const r = await gh(env, path + "?ref=" + env.BRANCH); return r.ok ? (await r.json()).sha : undefined; }
async function put(env, path, b64, msg) {
  const r = await gh(env, path, { method: "PUT", body: JSON.stringify({ message: msg, content: b64, branch: env.BRANCH, sha: await shaOf(env, path) }) });
  if (!r.ok) throw new Error("GitHub " + r.status + " on " + path);
}
async function del(env, path, msg) { const sha = await shaOf(env, path); if (sha) await gh(env, path, { method: "DELETE", body: JSON.stringify({ message: msg, sha, branch: env.BRANCH }) }); }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(env) });
    if (req.method !== "POST") return json(env, { error: "Not found" }, 404);
    if (req.headers.get("Origin") !== env.ALLOWED_ORIGIN) return json(env, { error: "Forbidden origin" }, 403);
    const tenants = JSON.parse(env.TENANTS || "{}");
    try {
      if (url.pathname === "/login") {
        const { slug, password } = await req.json();
        const ip = req.headers.get("CF-Connecting-IP") || "?"; const f = fails.get(ip) || { n: 0, t: 0 };
        if (f.n >= 5 && Date.now() - f.t < 10 * 60e3) return json(env, { error: "Too many attempts. Try again in 10 minutes." }, 429);
        const t = SLUG.test(slug || "") && tenants[slug];
        const ok = t && same(await sha256(slug + ":" + String(password || "")), String(t.hash).toLowerCase());
        if (!ok) { fails.set(ip, { n: f.n + 1, t: Date.now() }); return json(env, { error: "Invalid login" }, 401); }
        fails.delete(ip);
        return json(env, { token: await makeToken(env, slug) });
      }
      if (url.pathname === "/publish") {
        const slug = await readToken(env, (req.headers.get("Authorization") || "").replace(/^Bearer /, ""));
        if (!slug || !tenants[slug]) return json(env, { error: "Please sign in again" }, 401);
        const len = +req.headers.get("Content-Length") || 0; if (len > 95 * 1048576) return json(env, { error: "Upload too large. Publish in smaller batches." }, 413);
        const body = await req.json();
        if (body.slug !== slug) return json(env, { error: "Wrong website" }, 403);
        const site = cleanSite(body.site, slug);
        const plan = { images: tenants[slug].images || 200, videos: tenants[slug].videos || 30, bytes: (tenants[slug].mb || 1024) * 1048576 };
        const media = Array.isArray(site.media) ? site.media : [];
        const groups = new Set(media.filter((m) => m.type !== "video").map((m) => m.group || m.path));
        const vids = media.filter((m) => m.type === "video").length;
        const files = (body.files || []).map((f) => { if (!MEDIA_RE(slug).test(f.path)) throw new Error("Bad file path"); const bin = Uint8Array.from(atob(f.content), (c) => c.charCodeAt(0)); if (!magicOK(bin, f.path)) throw new Error("File is not a real image/video: " + f.path); return { ...f, size: bin.length }; });
        const total = media.reduce((a, m) => a + (m.bytes || 0), 0);
        if (groups.size > plan.images) return json(env, { error: `Image limit reached (${plan.images}). Extra images are billed separately.` }, 402);
        if (vids > plan.videos) return json(env, { error: `Video limit reached (${plan.videos}).` }, 402);
        if (total > plan.bytes) return json(env, { error: "Storage limit reached." }, 402);
        for (const m of media) { const f = files.find((x) => x.path === m.path); if (f) m.bytes = f.size; }
        for (const f of files) await put(env, f.path, f.content, "Media upload: " + slug);
        for (const p of body.remove || []) if (MEDIA_RE(slug).test(p)) await del(env, p, "Remove media: " + slug);
        const u8 = enc.encode(JSON.stringify(site, null, 1)); let bin = ""; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        const data = btoa(bin);
        await put(env, "data/sites/" + slug + ".json", data, "Publish: " + slug);
        return json(env, { ok: true });
      }
      return json(env, { error: "Not found" }, 404);
    } catch (e) { return json(env, { error: String(e.message || e) }, 400); }
  },
};
