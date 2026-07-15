const { esc } = require("./lib/util");

const CSS = `
:root{--accent:#C0392B;--dark:#1A1A2E;--bg:#FAF7F2;--card:#fff;--muted:#777;--line:#eee}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--dark);min-height:100vh}
.wrap{max-width:520px;margin:0 auto;padding:24px 16px}
.wide{max-width:900px}
.card{background:var(--card);border-radius:16px;padding:24px;box-shadow:0 2px 12px rgba(0,0,0,.06);margin-bottom:16px}
h1{font-size:1.4rem;margin-bottom:4px} h2{font-size:1.1rem;margin-bottom:10px}
.sub{color:var(--muted);font-size:.92rem;margin-bottom:16px}
.stars{display:flex;gap:8px;justify-content:center;margin:18px 0}
.star{font-size:2.6rem;background:none;border:none;cursor:pointer;color:#ddd;transition:transform .1s}
.star.on{color:#F5B301} .star:active{transform:scale(1.2)}
textarea,input,select{width:100%;padding:12px;border:1px solid #ddd;border-radius:10px;font-size:1rem;font-family:inherit;background:#fff}
textarea{min-height:90px;resize:vertical}
.btn{display:inline-block;width:100%;padding:14px;margin-top:12px;background:var(--accent);color:#fff;border:none;border-radius:10px;font-size:1.05rem;font-weight:600;cursor:pointer;text-align:center;text-decoration:none}
.btn.gray{background:#666}.btn.ghost{background:#fff;color:var(--accent);border:2px solid var(--accent)}
.btn:disabled{opacity:.5;cursor:default}
.hidden{display:none}
.center{text-align:center}
.big{font-size:3rem}
.pill{display:inline-block;padding:2px 10px;border-radius:99px;font-size:.78rem;font-weight:600}
.pill.sent{background:#e8f8ee;color:#1e7d3f}.pill.demo{background:#fff4dc;color:#946200}.pill.failed{background:#fdecea;color:#b3261e}
table{width:100%;border-collapse:collapse;font-size:.92rem}
th,td{text-align:left;padding:9px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--muted);font-weight:600;font-size:.8rem;text-transform:uppercase;letter-spacing:.04em}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:16px}
.stat{background:var(--card);border-radius:12px;padding:16px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.05)}
.stat .v{font-size:1.7rem;font-weight:700;color:var(--accent)}
.stat .l{font-size:.8rem;color:var(--muted)}
.bar{height:8px;background:#eee;border-radius:4px;overflow:hidden;margin:2px 0 8px}
.bar i{display:block;height:100%;background:#F5B301}
a{color:var(--accent)} .mt{margin-top:16px}
.note{background:#fff4dc;border-radius:10px;padding:12px;font-size:.88rem;color:#946200;margin-bottom:16px}
.brand{font-weight:800;letter-spacing:.02em}
.topbar{display:flex;justify-content:space-between;align-items:center;padding:14px 4px;max-width:900px;margin:0 auto}
pre.summary{white-space:pre-wrap;font-family:inherit;background:#faf7f2;border-radius:10px;padding:14px;font-size:.95rem;line-height:1.5}
label{font-size:.85rem;color:var(--muted);display:block;margin:10px 0 4px}
.tscroll{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 -8px;padding:0 8px}
.tscroll table{min-width:560px}
.sub{overflow-wrap:anywhere}
@media(max-width:520px){
  .wrap{padding:14px 10px}
  .card{padding:18px 14px;border-radius:14px}
  h1{font-size:1.22rem}
  .stars{gap:12px}
  .star{font-size:2.9rem;padding:2px}
  .grid{grid-template-columns:1fr 1fr;gap:9px}
  .stat{padding:12px}
  .stat .v{font-size:1.45rem}
  .topbar{padding:12px 6px}
  th,td{padding:8px 6px}
  .btn{padding:15px}
}
`;

function layout(title, body, { wide = false } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>${CSS}</style></head>
<body><div class="wrap${wide ? " wide" : ""}">${body}</div></body></html>`;
}

// ---------- customer review page ----------
function reviewPage(cafe) {
  const hasGoogle = !!cafe.place_id;
  const gUrl = hasGoogle ? `https://search.google.com/local/writereview?placeid=${esc(cafe.place_id)}` : "";
  return layout(`Rate ${cafe.name}`, `
<div class="card center" id="form-card">
  <h1>How was ${esc(cafe.name)}?</h1>
  <p class="sub">Takes 10 seconds. Your feedback goes straight to the owner.</p>
  <div class="stars" id="stars">
    ${[1,2,3,4,5].map(n => `<button class="star" data-v="${n}" aria-label="${n} star">★</button>`).join("")}
  </div>
  <textarea id="comment" placeholder="Anything we should know? (optional)"></textarea>
  <button class="btn" id="submit" disabled>Send feedback</button>
</div>

<div class="card center hidden" id="thanks-card">
  <div class="big">🙏</div>
  <h1>Thank you!</h1>
  <p class="sub" id="thanks-sub">Your feedback has been shared with the team.</p>
  ${hasGoogle ? `
  <p class="sub">Enjoying us? A public review helps other people find this place.</p>
  <a class="btn" href="${gUrl}" target="_blank" rel="noopener">Post on Google ★</a>
  <button class="btn ghost" id="copy" >Copy my comment</button>` : ""}
</div>

<p class="center sub mt">Powered by <span class="brand">Review AI</span></p>

<script>
let rating = 0;
const stars = [...document.querySelectorAll(".star")];
stars.forEach(s => s.addEventListener("click", () => {
  rating = +s.dataset.v;
  stars.forEach(x => x.classList.toggle("on", +x.dataset.v <= rating));
  document.getElementById("submit").disabled = false;
}));
document.getElementById("submit").addEventListener("click", async () => {
  const btn = document.getElementById("submit");
  btn.disabled = true; btn.textContent = "Sending…";
  const comment = document.getElementById("comment").value.trim();
  try {
    const r = await fetch("/api/review", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cafe_slug: ${JSON.stringify(cafe.slug)}, rating, comment })
    });
    if (!r.ok) throw new Error(await r.text());
    document.getElementById("form-card").classList.add("hidden");
    document.getElementById("thanks-card").classList.remove("hidden");
    const copyBtn = document.getElementById("copy");
    if (copyBtn) {
      if (!comment) copyBtn.classList.add("hidden");
      copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(comment);
        copyBtn.textContent = "Copied ✓";
      });
    }
  } catch (e) {
    btn.disabled = false; btn.textContent = "Send feedback";
    alert("Could not send — please try again.");
  }
});
</script>`);
}

// ---------- cashier page ----------
function cashierPage(cafe, { sent = false, error = "" } = {}) {
  return layout(`${cafe.name} — send review request`, `
<div class="card">
  <h1>${esc(cafe.name)}</h1>
  <p class="sub">Send a WhatsApp review request after the customer pays.</p>
  ${sent ? `<div class="note" style="background:#e8f8ee;color:#1e7d3f">✓ Request queued for WhatsApp.</div>` : ""}
  ${error ? `<div class="note" style="background:#fdecea;color:#b3261e">${esc(error)}</div>` : ""}
  <form method="POST" action="/c/${esc(cafe.slug)}">
    <label>Customer WhatsApp number</label>
    <input name="phone" type="tel" placeholder="98765 43210" required autofocus>
    <label>Staff PIN</label>
    <input name="pin" type="password" placeholder="PIN" required>
    <button class="btn" type="submit">Send review request</button>
  </form>
</div>
<p class="center sub">Powered by <span class="brand">Review AI</span></p>`);
}

// ---------- QR page ----------
function qrPage(cafe, baseUrl) {
  const target = `${baseUrl}/r/${cafe.slug}`;
  const img = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&data=${encodeURIComponent(target)}`;
  return layout(`${cafe.name} — QR code`, `
<div class="card center">
  <h1>${esc(cafe.name)}</h1>
  <p class="sub">Print this and put it on the counter, table tents, or the bill.</p>
  <img src="${img}" alt="QR code" width="280" height="280" style="border-radius:12px">
  <p class="sub mt">${esc(target)}</p>
  <a class="btn ghost" href="${img.replace("360x360","1000x1000")}" download="review-qr.png" target="_blank">Download large PNG</a>
</div>`);
}

// ---------- dashboard: login ----------
function loginPage(error = "") {
  return layout("Review AI — login", `
<div class="card">
  <h1 class="brand">Review AI</h1>
  <p class="sub">Owner dashboard</p>
  ${error ? `<div class="note" style="background:#fdecea;color:#b3261e">${esc(error)}</div>` : ""}
  <form method="POST" action="/api/login">
    <label>Password</label>
    <input name="password" type="password" required autofocus>
    <button class="btn" type="submit">Log in</button>
  </form>
</div>`);
}

// ---------- dashboard: home ----------
function dashHome(cafes, { live, created = "", error = "" } = {}) {
  return layout("Review AI — dashboard", `
<div class="topbar"><span class="brand">Review AI</span><a href="/api/logout">Log out</a></div>
${live ? "" : `<div class="note">Demo mode — data is stored in memory and resets on restart. Connect Supabase (see README) to go live.</div>`}
${created ? `<div class="note" style="background:#e8f8ee;color:#1e7d3f">✓ Cafe created: ${esc(created)}</div>` : ""}
${error ? `<div class="note" style="background:#fdecea;color:#b3261e">${esc(error)}</div>` : ""}
<div class="card">
  <h2>Your cafes</h2>
  <table><tr><th>Name</th><th>Links</th></tr>
  ${cafes.map(c => `<tr>
    <td><strong><a href="/dashboard/${esc(c.slug)}">${esc(c.name)}</a></strong><br><span class="sub">${esc(c.slug)}</span></td>
    <td>
      <a href="/r/${esc(c.slug)}" target="_blank">Review page</a> ·
      <a href="/c/${esc(c.slug)}" target="_blank">Cashier</a> ·
      <a href="/qr/${esc(c.slug)}" target="_blank">QR</a>
    </td></tr>`).join("")}
  </table>
</div>
<div class="card">
  <h2>Add a cafe</h2>
  <form method="POST" action="/api/cafes">
    <label>Cafe name</label><input name="name" required placeholder="Blue Tokai, Koramangala">
    <label>Google Place ID (optional — enables the “Post on Google” button)</label>
    <input name="place_id" placeholder="ChIJ…  (find it at developers.google.com/maps → Place ID Finder)">
    <label>Staff PIN for cashier page</label><input name="cashier_pin" required placeholder="4-digit PIN">
    <button class="btn" type="submit">Create cafe</button>
  </form>
</div>`, { wide: true });
}

// ---------- dashboard: cafe detail ----------
function dashCafe(cafe, reviews, sends, stats, baseUrl) {
  const dist = stats.dist;
  const max = Math.max(1, ...dist);
  const stars = n => "★".repeat(n) + "☆".repeat(5 - n);
  return layout(`${cafe.name} — Review AI`, `
<div class="topbar"><a href="/dashboard">← All cafes</a><span class="brand">Review AI</span></div>
<h1>${esc(cafe.name)}</h1>
<p class="sub">
  Review page: <a href="${baseUrl}/r/${esc(cafe.slug)}" target="_blank">${esc(baseUrl)}/r/${esc(cafe.slug)}</a> ·
  <a href="/qr/${esc(cafe.slug)}" target="_blank">QR code</a> ·
  Cashier PIN: <strong>${esc(cafe.cashier_pin || "—")}</strong> ·
  POS webhook secret: <strong>${esc(cafe.pos_secret || "—")}</strong>
</p>

<div class="grid">
  <div class="stat"><div class="v">${stats.n}</div><div class="l">reviews</div></div>
  <div class="stat"><div class="v">${stats.avg || "—"}</div><div class="l">avg rating</div></div>
  <div class="stat"><div class="v">${dist[0] + dist[1]}</div><div class="l">1–2★ (needs attention)</div></div>
  <div class="stat"><div class="v">${sends.length}</div><div class="l">recent WhatsApp sends</div></div>
</div>

<div class="card">
  <h2>Rating breakdown</h2>
  ${[5,4,3,2,1].map(n => `
    <div style="display:flex;align-items:center;gap:8px">
      <span style="width:52px;font-size:.85rem">${n}★ (${dist[n-1]})</span>
      <div class="bar" style="flex:1"><i style="width:${Math.round(dist[n-1] / max * 100)}%"></i></div>
    </div>`).join("")}
</div>

<div class="card">
  <h2>AI summary</h2>
  <div id="summary-box"><p class="sub">Generate a plain-language report of what's working and what keeps going wrong.</p></div>
  <button class="btn gray" id="gen" style="width:auto;padding:10px 22px">Generate summary</button>
</div>

<div class="card">
  <h2>Latest reviews</h2>
  ${reviews.length === 0 ? `<p class="sub">No reviews yet. Open the review page or scan the QR to test it.</p>` : `
  <div class="tscroll"><table><tr><th>Rating</th><th>Comment</th><th>Source</th><th>When</th></tr>
  ${reviews.slice(0, 50).map(r => `<tr>
    <td style="color:#F5B301;white-space:nowrap">${stars(r.rating)}</td>
    <td>${esc(r.comment || "—")}</td>
    <td>${esc(r.source)}</td>
    <td class="sub">${esc(String(r.created_at).slice(0, 16).replace("T", " "))}</td>
  </tr>`).join("")}</table></div>`}
</div>

<div class="card">
  <h2>WhatsApp send log</h2>
  ${sends.length === 0 ? `<p class="sub">No sends yet. Use the cashier page or the POS webhook.</p>` : `
  <div class="tscroll"><table><tr><th>Phone</th><th>Status</th><th>Detail</th><th>When</th></tr>
  ${sends.map(s => `<tr>
    <td>${esc(s.phone)}</td>
    <td><span class="pill ${esc(s.status)}">${esc(s.status)}</span></td>
    <td class="sub">${esc((s.detail || "").slice(0, 120))}</td>
    <td class="sub">${esc(String(s.created_at).slice(0, 16).replace("T", " "))}</td>
  </tr>`).join("")}</table></div>`}
</div>

<script>
document.getElementById("gen").addEventListener("click", async () => {
  const btn = document.getElementById("gen"), box = document.getElementById("summary-box");
  btn.disabled = true; btn.textContent = "Thinking…";
  try {
    const r = await fetch("/api/summary", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cafe_slug: ${JSON.stringify(cafe.slug)} })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    box.innerHTML = '<pre class="summary"></pre>';
    box.querySelector("pre").textContent = d.summary;
  } catch (e) {
    box.innerHTML = '<p class="sub" style="color:#b3261e">Error: ' + e.message + '</p>';
  }
  btn.disabled = false; btn.textContent = "Regenerate";
});
</script>`, { wide: true });
}

function notFound() {
  return layout("Not found", `<div class="card center"><h1>404</h1><p class="sub">This page doesn't exist.</p></div>`);
}

function landing() {
  return layout("Review AI", `
<div class="card center">
  <h1 class="brand" style="font-size:2rem">Review AI</h1>
  <p class="sub">Automated review collection & insights for cafes and restaurants.</p>
  <a class="btn" href="/dashboard" style="width:auto;padding:12px 28px;display:inline-block">Owner dashboard</a>
</div>`);
}

module.exports = { reviewPage, cashierPage, qrPage, loginPage, dashHome, dashCafe, notFound, landing };
