function notFound(req, res) {
  res.status(404).json({ success: false, message: "Route not found." });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Duplicate key (unique index)
  if (err && err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {}).filter((f) => f !== "student");
    const label = fields.length ? fields.join(", ") : "value";
    return res.status(409).json({ success: false, message: `A record with the same ${label} already exists.` });
  }

  // Mongoose schema validation
  if (err && err.name === "ValidationError" && err.errors) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json({ success: false, message: errors[0].message, errors });
  }

  // Invalid ObjectId or bad type cast
  if (err && err.name === "CastError") {
    return res.status(400).json({ success: false, message: `Invalid value for ${err.path}.` });
  }

  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body is not valid JSON." });
  }
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large." });
  }

  const status = err && Number.isInteger(err.status) ? err.status : 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({
    success: false,
    message: status >= 500 ? "Internal server error." : err.message
  });
}

module.exports = { errorHandler, notFound };
