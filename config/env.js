require("dotenv").config();

const DEV_SECRET = "development_only_change_this_secret";
const isProd = process.env.NODE_ENV === "production";

function parseTrustProxy(value) {
  if (value === undefined || value === "") return isProd ? 1 : false;
  if (value === "true") return true;
  if (value === "false") return false;
  const asNumber = Number(value);
  return Number.isNaN(asNumber) ? value : asNumber;
}

const sessionSecret = process.env.SESSION_SECRET;
if (isProd && (!sessionSecret || sessionSecret.length < 32 || sessionSecret === DEV_SECRET)) {
  throw new Error("SESSION_SECRET must be set to a random value of at least 32 characters in production.");
}

module.exports = {
  isProd,
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/student_management_system",
  sessionSecret: sessionSecret || DEV_SECRET,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
};
