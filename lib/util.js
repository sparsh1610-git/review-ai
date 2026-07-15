const crypto = require("crypto");

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", c => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on("end", () => {
      const ct = req.headers["content-type"] || "";
      try {
        if (ct.includes("application/json")) return resolve(JSON.parse(data || "{}"));
        if (ct.includes("application/x-www-form-urlencoded")) {
          return resolve(Object.fromEntries(new URLSearchParams(data)));
        }
        resolve({ raw: data });
      } catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}

function cookies(req) {
  const out = {};
  (req.headers.cookie || "").split(";").forEach(p => {
    const i = p.indexOf("=");
    if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function sessionSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "demo-secret";
}

function adminToken() {
  return crypto.createHmac("sha256", sessionSecret()).update("admin-session").digest("hex");
}

function isAdmin(req) {
  return cookies(req).ra_admin === adminToken();
}

function normalizePhone(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length === 10) d = "91" + d;           // assume India
  if (d.length === 12 && d.startsWith("91")) return d;
  if (d.length >= 11 && d.length <= 15) return d; // other countries with cc
  return null;
}

function json(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

function html(res, code, body, headers = {}) {
  res.writeHead(code, { "Content-Type": "text/html; charset=utf-8", ...headers });
  res.end(body);
}

function redirect(res, to) {
  res.writeHead(302, { Location: to });
  res.end();
}

function slugify(s) {
  return String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

module.exports = { esc, readBody, cookies, adminToken, isAdmin, normalizePhone, json, html, redirect, slugify };
