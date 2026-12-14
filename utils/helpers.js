const crypto = require("crypto");

/** Returns a trimmed string, or undefined when the value is not a string (blocks object/array injection). */
const str = (value) => (typeof value === "string" ? value.trim() : undefined);

/** Escapes a user supplied string so it can be used literally inside a RegExp. */
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Copies only the listed keys (that are not undefined) from obj. Used to stop mass assignment. */
function pick(obj, keys) {
  const out = {};
  if (!obj || typeof obj !== "object") return out;
  for (const key of keys) if (obj[key] !== undefined) out[key] = obj[key];
  return out;
}

/**
 * Normalises a date (or "YYYY-MM-DD" string) to midnight UTC of that calendar day.
 * Returns null when the input is not a valid date.
 */
function dayStart(input) {
  if (typeof input === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(input.trim());
    if (m) {
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null;
    }
  }
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

/** Floor number from a room number: 204 -> 2, 101 -> 1, rooms below 100 -> 1. */
const floorOfRoom = (roomNumber) => Math.max(1, Math.floor(Number(roomNumber) / 100));

/** Cryptographically random password containing upper, lower, digit and symbol characters. */
function generatePassword(length = 12) {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "@#$%&*?"];
  const all = sets.join("");
  const chars = sets.map((s) => s[crypto.randomInt(s.length)]);
  while (chars.length < length) chars.push(all[crypto.randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

/** Reads ?page=&limit= safely. */
function paginate(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}

module.exports = { str, escapeRegex, pick, dayStart, floorOfRoom, generatePassword, paginate };
