const rateLimit = require("express-rate-limit");

const make = (limit, message, extra = {}) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message },
    ...extra
  });

// Only failed attempts count, so a whole campus behind one IP is not locked out by normal use.
const loginLimiter = make(20, "Too many failed sign-in attempts. Try again in 15 minutes.", {
  skipSuccessfulRequests: true
});
const passwordLimiter = make(10, "Too many password attempts. Try again in 15 minutes.", {
  skipSuccessfulRequests: true
});

module.exports = { loginLimiter, passwordLimiter };
