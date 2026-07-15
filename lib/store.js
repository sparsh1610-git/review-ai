// Storage adapter: Supabase (PostgREST) when configured, otherwise in-memory demo store.

const SB_URL = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
const LIVE = !!(SB_URL && SB_KEY);

// ---------- in-memory demo store ----------
const mem = {
  cafes: [{
    slug: "demo-cafe", name: "Demo Cafe",
    place_id: "ChIJN1t_tDeuEmsRUsoyG83frY4",
    cashier_pin: "1234", pos_secret: "demo-pos-secret",
    created_at: new Date().toISOString()
  }],
  reviews: [], sends: []
};
let seq = 0;
const uid = () => `mem-${Date.now()}-${++seq}`;

// ---------- supabase REST helpers ----------
async function sb(path, { method = "GET", body, query = "" } = {}) {
  const res = await fetch(`${SB_URL}/rest/v1/${path}${query}`, {
    method,
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      Prefer: method === "POST" ? "return=representation" : "return=minimal"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(`Supabase ${method} ${path}: ${res.status} ${await res.text()}`);
  if (res.status === 204) return null;
  return res.json();
}

const store = {
  live: LIVE,

  async listCafes() {
    if (!LIVE) return mem.cafes;
    return sb("cafes", { query: "?select=*&order=created_at.desc" });
  },

  async getCafe(slug) {
    if (!LIVE) return mem.cafes.find(c => c.slug === slug) || null;
    const rows = await sb("cafes", { query: `?slug=eq.${encodeURIComponent(slug)}&select=*&limit=1` });
    return rows[0] || null;
  },

  async createCafe(c) {
    if (!LIVE) {
      if (mem.cafes.some(x => x.slug === c.slug)) throw new Error("slug already exists");
      const row = { ...c, created_at: new Date().toISOString() };
      mem.cafes.push(row);
      return row;
    }
    const rows = await sb("cafes", { method: "POST", body: c });
    return rows[0];
  },

  async addReview(r) {
    const row = { rating: 0, comment: "", phone: "", source: "qr", ...r };
    if (!LIVE) {
      row.id = uid(); row.created_at = new Date().toISOString();
      mem.reviews.unshift(row);
      return row;
    }
    const rows = await sb("reviews", { method: "POST", body: row });
    return rows[0];
  },

  async listReviews(slug, limit = 200) {
    if (!LIVE) return mem.reviews.filter(r => r.cafe_slug === slug).slice(0, limit);
    return sb("reviews", { query: `?cafe_slug=eq.${encodeURIComponent(slug)}&select=*&order=created_at.desc&limit=${limit}` });
  },

  async addSend(s) {
    const row = { status: "demo", detail: "", ...s };
    if (!LIVE) {
      row.id = uid(); row.created_at = new Date().toISOString();
      mem.sends.unshift(row);
      return row;
    }
    const rows = await sb("sends", { method: "POST", body: row });
    return rows[0];
  },

  async listSends(slug, limit = 50) {
    if (!LIVE) return mem.sends.filter(s => s.cafe_slug === slug).slice(0, limit);
    return sb("sends", { query: `?cafe_slug=eq.${encodeURIComponent(slug)}&select=*&order=created_at.desc&limit=${limit}` });
  }
};

module.exports = store;
