const { floorOfRoom } = require("./helpers");

/**
 * Assigns students (already sorted) to rooms and seats.
 *
 * @param {Array} students  students in the order they should be seated
 * @param {{roomStart:number, roomEnd:number, studentsPerRoom:number}} cfg
 * @param {Map<string, Set<string>>} occupied  seats already taken by other exams at the same time,
 *        keyed by room number then seat number (e.g. "204" -> Set{"01","02"})
 * @returns {{allocations: Array, unplaced: number}}
 */
function allocateSeats(students, cfg, occupied = new Map()) {
  const allocations = [];
  let index = 0;
  for (let room = cfg.roomStart; room <= cfg.roomEnd && index < students.length; room++) {
    const roomNumber = String(room);
    const taken = occupied.get(roomNumber) || new Set();
    for (let seat = 1; seat <= cfg.studentsPerRoom && index < students.length; seat++) {
      const seatNumber = String(seat).padStart(2, "0");
      if (taken.has(seatNumber)) continue;
      allocations.push({ student: students[index++], roomNumber, seatNumber, floor: floorOfRoom(room) });
    }
  }
  return { allocations, unplaced: students.length - index };
}

module.exports = { allocateSeats };
