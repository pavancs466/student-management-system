const ExamAllotment = require("../models/ExamAllotment");
const RoomConfig = require("../models/RoomConfig");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const wrap = require("../utils/asyncHandler");
const { ROLES } = require("../utils/constants");
const { pick, str, escapeRegex, dayStart, paginate } = require("../utils/helpers");
const { allocateSeats } = require("../utils/allocation");
const { teacherDepartment } = require("../utils/scope");

const FIELDS = [
  "examName",
  "subject",
  "examDate",
  "startTime",
  "endTime",
  "semester",
  "department",
  "roomNumber",
  "floor",
  "building",
  "seatNumber",
  "invigilator",
  "instructions"
];

const populateStudent = ["student", "name usn department semester"];

/** True when another student already holds that seat in an overlapping exam slot. */
function seatTaken(a, excludeId) {
  const filter = {
    examDate: a.examDate,
    building: a.building,
    roomNumber: a.roomNumber,
    seatNumber: a.seatNumber,
    startTime: { $lt: a.endTime },
    endTime: { $gt: a.startTime }
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return ExamAllotment.exists(filter);
}

const listAllotments = wrap(async (req, res) => {
  const filter = {};
  const semester = parseInt(req.query.semester, 10);
  if (semester >= 1 && semester <= 8) filter.semester = semester;
  const department = str(req.query.department);
  if (department) filter.department = department;
  const examName = str(req.query.examName);
  if (examName) filter.examName = new RegExp(escapeRegex(examName), "i");

  if (req.user.role === ROLES.STUDENT) {
    if (!req.user.studentId) {
      return res.status(404).json({ success: false, message: "Student profile is not linked to this account." });
    }
    filter.student = req.user.studentId; // students only ever see their own seat
  } else if (req.user.role === ROLES.TEACHER) {
    const ownDepartment = await teacherDepartment(req.user);
    if (!ownDepartment) return res.json({ success: true, count: 0, total: 0, allotments: [] });
    filter.department = ownDepartment;
  }

  const { limit, skip } = paginate(req.query, { defaultLimit: 200, maxLimit: 500 });
  const [allotments, total] = await Promise.all([
    ExamAllotment.find(filter)
      .populate(...populateStudent)
      .sort({ examDate: 1, startTime: 1, roomNumber: 1, seatNumber: 1 })
      .skip(skip)
      .limit(limit),
    ExamAllotment.countDocuments(filter)
  ]);
  res.json({ success: true, count: allotments.length, total, allotments });
});

const createAllotment = wrap(async (req, res) => {
  const data = pick(req.body, FIELDS);
  data.examDate = dayStart(data.examDate);
  if (!(await Student.exists({ _id: req.body.student }))) {
    return res.status(404).json({ success: false, message: "Student not found." });
  }
  if (await seatTaken(data)) {
    return res.status(409).json({ success: false, message: "That seat is already taken in an overlapping exam." });
  }
  const allotment = await ExamAllotment.create({ ...data, student: req.body.student, createdBy: req.user._id });
  await allotment.populate(...populateStudent);
  res.status(201).json({ success: true, message: "Exam room allotment created.", allotment });
});

const updateAllotment = wrap(async (req, res) => {
  const allotment = await ExamAllotment.findById(req.params.id);
  if (!allotment) return res.status(404).json({ success: false, message: "Exam allotment not found." });

  const data = pick(req.body, FIELDS);
  if (data.examDate) data.examDate = dayStart(data.examDate);
  allotment.set(data);
  if (allotment.startTime >= allotment.endTime) {
    return res.status(400).json({ success: false, message: "End time must be after start time." });
  }
  if (await seatTaken(allotment.toObject(), allotment._id)) {
    return res.status(409).json({ success: false, message: "That seat is already taken in an overlapping exam." });
  }
  await allotment.save();
  await allotment.populate(...populateStudent);
  return res.json({ success: true, message: "Exam allotment updated.", allotment });
});

const deleteAllotment = wrap(async (req, res) => {
  const allotment = await ExamAllotment.findByIdAndDelete(req.params.id);
  if (!allotment) return res.status(404).json({ success: false, message: "Exam allotment not found." });
  return res.json({ success: true, message: "Exam allotment deleted." });
});

/**
 * Seats every student of a department + semester, sorted by USN, using the configured rooms.
 * - Seats held by other exams in an overlapping time slot are skipped, so rooms are never double-booked.
 * - Floors come from the room number (room 204 -> floor 2).
 * - Teachers of the same department are assigned as invigilators, one per room.
 * - Existing allotments of the same exam are replaced; if saving fails they are restored.
 */
const autoAllocate = wrap(async (req, res) => {
  const { examName, subject, startTime, endTime, semester, department } = req.body;
  const examDate = dayStart(req.body.examDate);
  if (!examDate) return res.status(400).json({ success: false, message: "Exam date is invalid." });

  const cfg = await RoomConfig.findOne();
  if (!cfg) return res.status(400).json({ success: false, message: "Admin must configure rooms first." });

  const students = await Student.find({ semester, department }).sort({ usn: 1 }).lean();
  if (!students.length) return res.status(404).json({ success: false, message: "No matching students found." });
  const studentIds = students.map((s) => s._id);

  // Allotments being replaced: the same exam (name + subject) for these students / this class
  const scope = { examName, subject, $or: [{ department, semester }, { student: { $in: studentIds } }] };

  const busy = await ExamAllotment.find({
    examDate,
    building: cfg.building,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
    $nor: [scope]
  })
    .select("roomNumber seatNumber")
    .lean();
  const occupied = new Map();
  for (const { roomNumber, seatNumber } of busy) {
    if (!occupied.has(roomNumber)) occupied.set(roomNumber, new Set());
    occupied.get(roomNumber).add(seatNumber);
  }

  const { allocations, unplaced } = allocateSeats(students, cfg, occupied);
  if (unplaced > 0) {
    return res.status(400).json({
      success: false,
      message: `${unplaced} of ${students.length} students cannot be seated: the configured rooms are full for that time slot. Increase rooms or capacity.`
    });
  }

  // One invigilator per room, from the same department; remaining rooms stay unassigned.
  const teachers = await Teacher.find({ department }).sort({ teacherCode: 1 }).lean();
  const roomOrder = [...new Set(allocations.map((a) => a.roomNumber))];
  const invigilatorOf = new Map(roomOrder.map((room, i) => [room, teachers[i]?.name || "To be assigned"]));

  const docs = allocations.map((a) => ({
    examName,
    subject,
    examDate,
    startTime,
    endTime,
    semester,
    department,
    building: cfg.building,
    roomNumber: a.roomNumber,
    seatNumber: a.seatNumber,
    floor: a.floor,
    invigilator: invigilatorOf.get(a.roomNumber),
    student: a.student._id,
    createdBy: req.user._id
  }));

  const previous = await ExamAllotment.find(scope).lean();
  await ExamAllotment.deleteMany(scope);
  try {
    await ExamAllotment.insertMany(docs);
  } catch (err) {
    // roll back: remove anything that was inserted and put the old allotments back
    await ExamAllotment.deleteMany({ examName, subject, student: { $in: studentIds } }).catch(() => {});
    if (previous.length) await ExamAllotment.insertMany(previous, { ordered: false }).catch(() => {});
    throw err;
  }

  res.status(201).json({
    success: true,
    message: `Allocated ${docs.length} students across ${roomOrder.length} rooms.`,
    count: docs.length
  });
});

module.exports = { listAllotments, createAllotment, updateAllotment, deleteAllotment, autoAllocate };
