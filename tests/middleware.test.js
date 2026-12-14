const test = require("node:test");
const assert = require("node:assert/strict");
const sanitize = require("../middleware/sanitize");
const { errorHandler } = require("../middleware/errorHandler");

function fakeRes() {
  return {
    code: null,
    body: null,
    headersSent: false,
    status(c) {
      this.code = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    }
  };
}

test("sanitize strips operator keys from body, query and params", () => {
  const req = { body: { a: { $ne: null }, ok: 1, nested: [{ $gt: 1, fine: 2 }] }, query: { "x.y": 1, department: { $ne: "CSE" } }, params: {} };
  sanitize(req, {}, () => {});
  assert.deepEqual(req.body, { a: {}, ok: 1, nested: [{ fine: 2 }] });
  assert.deepEqual(req.query, { department: {} });
});

test("errorHandler maps duplicate keys to 409", () => {
  const res = fakeRes();
  errorHandler({ code: 11000, keyPattern: { usn: 1 } }, {}, res, () => {});
  assert.equal(res.code, 409);
  assert.match(res.body.message, /usn/);
});

test("errorHandler maps validation and cast errors to 400", () => {
  let res = fakeRes();
  errorHandler({ name: "ValidationError", errors: { age: { path: "age", message: "Too young" } } }, {}, res, () => {});
  assert.equal(res.code, 400);
  assert.equal(res.body.message, "Too young");

  res = fakeRes();
  errorHandler({ name: "CastError", path: "_id" }, {}, res, () => {});
  assert.equal(res.code, 400);
});

test("errorHandler hides internals on unexpected errors", () => {
  const original = console.error;
  console.error = () => {};
  const res = fakeRes();
  errorHandler(new Error("secret db detail"), {}, res, () => {});
  console.error = original;
  assert.equal(res.code, 500);
  assert.equal(res.body.message, "Internal server error.");
});
