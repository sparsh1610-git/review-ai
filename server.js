// Review AI — zero-dependency Node.js server.
// Run: node server.js  (configure via environment variables — see .env.example)

const http = require("http");
const store = require("./lib/store");
const wa = require("./lib/whatsapp");
const ai = require("./lib/ai");
const views = require("./views");
const { readBody, isAdmin, adminToken, normalizePhone, json, html, redirect, slugify, esc } = require("./lib/util");

const PORT = process.env.PORT || 3000;
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, "");
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "demo";

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE_URL);
  const path = url.pathname.replace(/\/$/, "") || "/";
  const method = req.method;

  try {
    // ---------- public ----------
    if (path === "/" && method === "GET") return html(res, 200, views.landing());

    let m;
    if ((m = path.match(/^\/r\/([a-z0-9-]+)$/)) && method === "GET") {
      const cafe = await store.getCafe(m[1]);
      return cafe ? html(res, 200, views.reviewPage(cafe)) : html(res, 404, views.notFound());
    }

    if (path === "/api/review" && method === "POST") {
      const b = await readBody(req);
      const cafe = await store.getCafe(String(b.cafe_slug || ""));
      const rating = Math.round(Number(b.rating));
      if (!cafe) return json(res, 404, { error: "unknown cafe" });
      if (!(rating >= 1 && rating <= 5)) return json(res, 400, { error: "rating must be 1-5" });
      const review = await store.addReview({
        cafe_slug: cafe.slug, rating,
        comment: String(b.comment || "").slice(0, 2000),
        phone: String(b.phone || "").slice(0, 20),
        source: String(b.source || "qr").slice(0, 20)
      });
      return json(res, 201, { ok: true, id: review.id });
    }

    if ((m = path.match(/^\/qr\/([a-z0-9-]+)$/)) && method === "GET") {
      const cafe = await store.getCafe(m[1]);
      return cafe ? html(res, 200, views.qrPage(cafe, BASE_URL)) : html(res, 404, views.notFound());
    }

    // ---------- cashier ----------
    if ((m = path.match(/^\/c\/([a-z0-9-]+)$/))) {
      const cafe = await store.getCafe(m[1]);
      if (!cafe) return html(res, 404, views.notFound());
      if (method === "GET") return html(res, 200, views.cashierPage(cafe));
      if (method === "POST") {
        const b = await readBody(req);
        if (String(b.pin) !== String(cafe.cashier_pin || ""))
          return html(res, 403, views.cashierPage(cafe, { error: "Wrong PIN." }));
        const phone = normalizePhone(b.phone);
        if (!phone) return html(res, 400, views.cashierPage(cafe, { error: "That phone number doesn't look right." }));
        await wa.sendReviewRequest(cafe, phone, "cashier");
        return html(res, 200, views.cashierPage(cafe, { sent: true }));
      }
    }

    // ---------- POS webhook ----------
    // POST /api/webhook/pos  { cafe_slug, phone, secret }  (or x-pos-secret header)
    if (path === "/api/webhook/pos" && method === "POST") {
      const b = await readBody(req);
      const cafe = await store.getCafe(String(b.cafe_slug || ""));
      if (!cafe) return json(res, 404, { error: "unknown cafe" });
      const secret = req.headers["x-pos-secret"] || b.secret;
      if (!cafe.pos_secret || secret !== cafe.pos_secret) return json(res, 403, { error: "bad secret" });
      const phone = normalizePhone(b.phone);
      if (!phone) return json(res, 400, { error: "invalid phone" });
      const send = await wa.sendReviewRequest(cafe, phone, "pos");
      return json(res, 202, { ok: true, status: send.status });
    }

    // ---------- auth ----------
    if (path === "/api/login" && method === "POST") {
      const b = await readBody(req);
      if (String(b.password) !== ADMIN_PASSWORD)
        return html(res, 403, views.loginPage("Wrong password."));
      res.setHeader("Set-Cookie", `ra_admin=${adminToken()}; HttpOnly; Path=/; Max-Age=2592000; SameSite=Lax`);
      return redirect(res, "/dashboard");
    }
    if (path === "/api/logout") {
      res.setHeader("Set-Cookie", "ra_admin=; Path=/; Max-Age=0");
      return redirect(res, "/dashboard");
    }

    // ---------- dashboard (admin) ----------
    if (path === "/dashboard" && method === "GET") {
      if (!isAdmin(req)) return html(res, 200, views.loginPage());
      const cafes = await store.listCafes();
      return html(res, 200, views.dashHome(cafes, {
        live: store.live,
        created: url.searchParams.get("created") || "",
        error: url.searchParams.get("error") || ""
      }));
    }

    if ((m = path.match(/^\/dashboard\/([a-z0-9-]+)$/)) && method === "GET") {
      if (!isAdmin(req)) return html(res, 200, views.loginPage());
      const cafe = await store.getCafe(m[1]);
      if (!cafe) return html(res, 404, views.notFound());
      const [reviews, sends] = await Promise.all([store.listReviews(cafe.slug), store.listSends(cafe.slug)]);
      return html(res, 200, views.dashCafe(cafe, reviews, sends, ai.basicStats(reviews), BASE_URL));
    }

    if (path === "/api/cafes" && method === "POST") {
      if (!isAdmin(req)) return json(res, 403, { error: "not logged in" });
      const b = await readBody(req);
      const name = String(b.name || "").trim();
      if (!name) return redirect(res, "/dashboard?error=Name+is+required");
      const slug = slugify(b.slug || name);
      try {
        await store.createCafe({
          slug, name,
          place_id: String(b.place_id || "").trim(),
          cashier_pin: String(b.cashier_pin || "").trim(),
          pos_secret: require("crypto").randomBytes(12).toString("hex")
        });
        return redirect(res, `/dashboard?created=${encodeURIComponent(name)}`);
      } catch (e) {
        return redirect(res, `/dashboard?error=${encodeURIComponent(String(e.message).slice(0, 120))}`);
      }
    }

    if (path === "/api/summary" && method === "POST") {
      if (!isAdmin(req)) return json(res, 403, { error: "not logged in" });
      const b = await readBody(req);
      const cafe = await store.getCafe(String(b.cafe_slug || ""));
      if (!cafe) return json(res, 404, { error: "unknown cafe" });
      const reviews = await store.listReviews(cafe.slug);
      if (!reviews.length) return json(res, 400, { error: "No reviews yet — nothing to summarise." });
      const result = await ai.summarize(cafe, reviews);
      return json(res, 200, result);
    }

    // health check for hosting platforms (+ live DB diagnostic)
    if (path === "/healthz") {
      const out = { ok: true, live: store.live };
      if (store.live) {
        out.supabase_host = String(process.env.SUPABASE_URL || "")
          .replace(/^https?:\/\//, "").split("/")[0];
        out.key_prefix = String(process.env.SUPABASE_SERVICE_KEY || "").slice(0, 10);
        out.key_length = String(process.env.SUPABASE_SERVICE_KEY || "").length;
        try {
          await store.listCafes();
          out.db = "ok";
        } catch (e) {
          out.db = "ERROR";
          out.detail = String(e.message).slice(0, 300);
          if (e.cause) out.cause = String(e.cause.code || e.cause.message || e.cause).slice(0, 200);
        }
      }
      return json(res, 200, out);
    }

    return html(res, 404, views.notFound());
  } catch (e) {
    console.error(`[error] ${method} ${path}:`, e.message);
    if (path.startsWith("/api/")) return json(res, 500, { error: "Something went wrong. Check server logs." });
    return html(res, 500, views.notFound());
  }
});

server.listen(PORT, () => {
  console.log(`Review AI running on ${BASE_URL}`);
  console.log(`  storage:  ${store.live ? "Supabase (live)" : "in-memory DEMO mode"}`);
  console.log(`  whatsapp: ${wa.CONFIGURED ? "configured" : "demo mode"}`);
  console.log(`  ai:       ${process.env.ANTHROPIC_API_KEY ? "configured" : "off"}`);
});
