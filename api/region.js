/**
 * GET /api/region -> { "country": "IN" }
 *
 * Tells the page which country the visitor is in, so it can show rupees or dollars without asking for any permission.
 * The country comes from the header the host adds to every request (`x-vercel-ip-country`, or `cf-ipcountry` behind
 * Cloudflare). Nothing is stored or logged, and no other request data is read or returned.
 * `country` is null when no header exists (local development); the page then falls back to the browser time zone.
 */
export default function handler(req, res) {
  const pick = (name) => {
    const v = req.headers[name];
    const s = (Array.isArray(v) ? v[0] : v || "").trim().toUpperCase();
    return /^[A-Z]{2}$/.test(s) && s !== "XX" && s !== "T1" ? s : null;
  };
  const country = pick("x-vercel-ip-country") || pick("cf-ipcountry");
  res.setHeader("Cache-Control", "private, max-age=3600");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.statusCode = 200;
  res.end(JSON.stringify({ country }));
}
