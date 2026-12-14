const { allowedOrigins } = require("../config/env");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defence: browsers always send an Origin header on cross-site state-changing requests.
 * Reject those whose Origin host is not this server (or an explicitly allowed host).
 */
function sameOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.get("origin");
  if (!origin) return next(); // non-browser clients (curl, tests)
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch (_err) {
    return res.status(403).json({ success: false, message: "Invalid request origin." });
  }
  if (originHost === req.get("host") || allowedOrigins.includes(originHost)) return next();
  return res.status(403).json({ success: false, message: "Cross-site request blocked." });
}

module.exports = sameOrigin;
