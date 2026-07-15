// AI summary of reviews via the Claude API. Graceful fallback without an API key.

const KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5";

function basicStats(reviews) {
  const n = reviews.length;
  if (!n) return { n: 0, avg: 0, dist: [0, 0, 0, 0, 0] };
  const dist = [0, 0, 0, 0, 0];
  let sum = 0;
  for (const r of reviews) { sum += r.rating; dist[r.rating - 1]++; }
  return { n, avg: +(sum / n).toFixed(2), dist };
}

async function summarize(cafe, reviews) {
  const stats = basicStats(reviews);
  if (!KEY) {
    return {
      ai: false, stats,
      summary: "AI summaries are off — add ANTHROPIC_API_KEY in your environment settings to enable them. " +
        `Basic stats: ${stats.n} reviews, average rating ${stats.avg}/5.`
    };
  }
  const sample = reviews.slice(0, 150).map(r =>
    `[${r.rating}/5] ${String(r.comment || "").slice(0, 300) || "(no comment)"}`
  ).join("\n");

  const prompt = `You are analysing customer reviews for "${cafe.name}", a cafe/restaurant in India.

Reviews (newest first, one per line as [rating/5] comment):
${sample}

Write a concise owner-facing report in plain text (no markdown headers) with exactly these four short sections, each 1-3 sentences:
Overall: overall sentiment and rating trend.
Working well: top things customers praise.
Problems: recurring complaints, with rough counts if a theme appears 2+ times.
Do next: the single highest-impact fix, phrased as a concrete instruction for staff.`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": KEY,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL, max_tokens: 600,
      messages: [{ role: "user", content: prompt }]
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Claude API: ${res.status} ${JSON.stringify(data).slice(0, 300)}`);
  return { ai: true, stats, summary: data.content?.[0]?.text || "(empty response)" };
}

module.exports = { summarize, basicStats };
