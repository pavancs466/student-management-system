/**
 * Removes keys beginning with "$" or containing "." from request data so that payloads such as
 * {"department": {"$ne": null}} can never reach a MongoDB query as operators (NoSQL injection).
 */
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (key.startsWith("$") || key.includes(".")) delete value[key];
      else value[key] = clean(value[key]);
    }
  }
  return value;
}

function sanitizeRequest(req, res, next) {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
}

module.exports = sanitizeRequest;
module.exports.clean = clean;
