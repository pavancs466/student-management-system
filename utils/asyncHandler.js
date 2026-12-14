// Wraps an async route handler so that rejected promises reach the Express error middleware.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
