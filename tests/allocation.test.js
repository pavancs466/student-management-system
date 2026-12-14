const test = require("node:test");
const assert = require("node:assert/strict");
const { allocateSeats } = require("../utils/allocation");

const cfg = { roomStart: 201, roomEnd: 202, studentsPerRoom: 2 };
const people = (n) => Array.from({ length: n }, (_, i) => ({ _id: `s${i}` }));

test("fills rooms in order with zero-padded seats and floor from room number", () => {
  const { allocations, unplaced } = allocateSeats(people(3), cfg);
  assert.equal(unplaced, 0);
  assert.deepEqual(allocations.map((a) => [a.roomNumber, a.seatNumber, a.floor]), [
    ["201", "01", 2],
    ["201", "02", 2],
    ["202", "01", 2]
  ]);
});

test("skips seats held by other exams in the same slot", () => {
  const occupied = new Map([["201", new Set(["01"])]]);
  const { allocations } = allocateSeats(people(2), cfg, occupied);
  assert.deepEqual(allocations.map((a) => `${a.roomNumber}-${a.seatNumber}`), ["201-02", "202-01"]);
});

test("reports students that do not fit", () => {
  assert.equal(allocateSeats(people(5), cfg).unplaced, 1);
});
