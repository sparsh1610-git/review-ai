// WhatsApp Cloud API sender. Falls back to "demo" mode when credentials are absent.

const store = require("./store");

const TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const TEMPLATE = process.env.WHATSAPP_TEMPLATE || "review_request";
const LANG = process.env.WHATSAPP_LANG || "en";
const CONFIGURED = !!(TOKEN && PHONE_ID);

// Template expectation (create it in Meta Business Manager and get it approved):
//   Name: review_request  | Category: UTILITY | Language: en
//   Body: "Thanks for visiting {{1}} today! How was your experience? It takes 10 seconds to tell us."
//   Button: URL button -> https://YOUR-APP-URL/r/{{1}}
async function sendReviewRequest(cafe, phone, source = "manual") {
  if (!CONFIGURED) {
    const reviewUrl = `${process.env.BASE_URL || ""}/r/${cafe.slug}`;
    return store.addSend({
      cafe_slug: cafe.slug, phone, status: "demo",
      detail: `WhatsApp not configured — would send template "${TEMPLATE}" linking to ${reviewUrl} (source: ${source})`
    });
  }

  const payload = {
    messaging_product: "whatsapp",
    to: phone,
    type: "template",
    template: {
      name: TEMPLATE,
      language: { code: LANG },
      components: [
        { type: "body", parameters: [{ type: "text", text: cafe.name }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: cafe.slug }] }
      ]
    }
  };

  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      return store.addSend({
        cafe_slug: cafe.slug, phone, status: "failed",
        detail: JSON.stringify(data.error || data).slice(0, 500)
      });
    }
    return store.addSend({
      cafe_slug: cafe.slug, phone, status: "sent",
      detail: `wamid: ${data.messages?.[0]?.id || "?"} (source: ${source})`
    });
  } catch (e) {
    return store.addSend({ cafe_slug: cafe.slug, phone, status: "failed", detail: String(e).slice(0, 500) });
  }
}

module.exports = { sendReviewRequest, CONFIGURED };
