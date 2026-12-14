const test = require("node:test");
const assert = require("node:assert/strict");
const { str, escapeRegex, pick, dayStart, floorOfRoom, generatePassword, paginate } = require("../utils/helpers");

test("str only accepts strings", () => {
  assert.equal(str("  hi "), "hi");
  assert.equal(str({ $ne: null }), undefined);
  assert.equal(str(["a"]), undefined);
});

test("escapeRegex neutralises regex metacharacters", () => {
  assert.equal(escapeRegex("(a+)+$"), "\\(a\\+\\)\\+\\$");
  assert.doesNotThrow(() => new RegExp(escapeRegex("[unclosed")));
});

test("pick whitelists keys", () => {
  assert.deepEqual(pick({ a: 1, role: "admin", b: undefined }, ["a", "b"]), { a: 1 });
});

test("dayStart normalises to midnight UTC and rejects bad dates", () => {
  assert.equal(dayStart("2026-12-13").toISOString(), "2026-12-13T00:00:00.000Z");
  assert.equal(dayStart("2026-12-13T18:45:00Z").toISOString(), "2026-12-13T00:00:00.000Z");
  assert.equal(dayStart("2026-02-31"), null);
  assert.equal(dayStart("not a date"), null);
  assert.equal(dayStart().getUTCHours(), 0);
});

test("floorOfRoom uses the hundreds digit", () => {
  assert.equal(floorOfRoom(204), 2);
  assert.equal(floorOfRoom(101), 1);
  assert.equal(floorOfRoom(12), 1);
});

test("generatePassword is random and complex", () => {
  const a = generatePassword();
  assert.equal(a.length, 12);
  assert.match(a, /[A-Z]/);
  assert.match(a, /[a-z]/);
  assert.match(a, /\d/);
  assert.match(a, /[@#$%&*?]/);
  assert.notEqual(a, generatePassword());
});

test("paginate clamps values", () => {
  assert.deepEqual(paginate({ page: "3", limit: "10" }), { page: 3, limit: 10, skip: 20 });
  assert.equal(paginate({ limit: "9999" }, { maxLimit: 100 }).limit, 100);
  assert.equal(paginate({ page: "-5" }).page, 1);
  assert.equal(paginate({ page: { $gt: 1 } }).page, 1);
});
