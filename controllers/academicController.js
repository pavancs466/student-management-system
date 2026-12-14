const RoomConfig = require("../models/RoomConfig");
const Timetable = require("../models/Timetable");
const Teacher = require("../models/Teacher");
const Student = require("../models/Student");
const wrap = require("../utils/asyncHandler");
const { ROLES, DAYS } = require("../utils/constants");
const { pick, str } = require("../utils/helpers");

/* ---------------- room / teacher-ID configuration ---------------- */

const CONFIG_FIELDS = [
  "building",
  "floorCount",
  "roomStart",
  "roomEnd",
  "studentsPerRoom",
  "teacherIdPrefix",
  "teacherIdStart",
  "teacherIdEnd"
];

const getConfig = wrap(async (req, res) => {
  res.json({ success: true, config: await RoomConfig.findOne() });
});

const saveConfig = wrap(async (req, res) => {
  const config = await RoomConfig.findOneAndUpdate(
    {},
    { $set: pick(req.body, CONFIG_FIELDS) },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, config });
});

/* ---------------- timetable ---------------- */

const TIMETABLE_FIELDS = [
  "academicYear",
  "semester",
  "department",
  "section",
  "day",
  "subject",
  "teacher",
  "room",
  "startTime",
  "endTime"
];

const byDayThenTime = (a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.startTime.localeCompare(b.startTime);

/** Looks for a session that overlaps in time and shares the teacher, the room or the class. */
async function findConflict(entry, excludeId) {
  const filter = {
    academicYear: entry.academicYear,
    day: entry.day,
    startTime: { $lt: entry.endTime },
    endTime: { $gt: entry.startTime },
    $or: [
      { teacher: entry.teacher },
      { room: entry.room },
      { semester: entry.semester, department: entry.department, section: entry.section || "A" }
    ]
  };
  if (excludeId) filter._id = { $ne: excludeId };
  const hit = await Timetable.findOne(filter);
  if (!hit) return null;
  if (String(hit.teacher) === String(entry.teacher)) return "This teacher already has a session during that time.";
  if (hit.room === entry.room) return `Room ${entry.room} is already booked during that time.`;
  return "This class already has another session during that time.";
}

const getTimetable = wrap(async (req, res) => {
  const filter = {};
  const { role } = req.user;

  if (role === ROLES.STUDENT) {
    const student = req.user.studentId && (await Student.findById(req.user.studentId));
    if (!student) return res.json({ success: true, timetable: [] });
    Object.assign(filter, { semester: student.semester, department: student.department, section: student.section || "A" });
  } else if (role === ROLES.TEACHER) {
    if (!req.user.teacherId) return res.json({ success: true, timetable: [] });
    filter.teacher = req.user.teacherId;
  } else {
    const semester = parseInt(req.query.semester, 10);
    if (semester >= 1 && semester <= 8) filter.semester = semester;
    const department = str(req.query.department);
    if (department) filter.department = department;
  }

  // Students and teachers see the most recent academic year only; admins see all unless they filter.
  const requestedYear = str(req.query.academicYear);
  if (requestedYear) filter.academicYear = requestedYear;
  else if (role !== ROLES.ADMIN) {
    const years = (await Timetable.find(filter).distinct("academicYear")).sort().reverse();
    if (years.length) filter.academicYear = years[0];
  }

  const items = await Timetable.find(filter).populate("teacher", "name teacherCode");
  items.sort(byDayThenTime);
  res.json({ success: true, timetable: items });
});

const createTimetable = wrap(async (req, res) => {
  const data = pick(req.body, TIMETABLE_FIELDS);
  data.section = (data.section || "A").toUpperCase();
  if (!(await Teacher.exists({ _id: data.teacher }))) {
    return res.status(400).json({ success: false, message: "Teacher not found." });
  }
  const conflict = await findConflict(data);
  if (conflict) return res.status(409).json({ success: false, message: `Timetable conflict: ${conflict}` });
  const item = await Timetable.create(data);
  return res.status(201).json({ success: true, item });
});

const updateTimetable = wrap(async (req, res) => {
  const item = await Timetable.findById(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: "Timetable entry not found." });

  item.set(pick(req.body, TIMETABLE_FIELDS));
  if (item.startTime >= item.endTime) {
    return res.status(400).json({ success: false, message: "End time must be after start time." });
  }
  if (item.isModified("teacher") && !(await Teacher.exists({ _id: item.teacher }))) {
    return res.status(400).json({ success: false, message: "Teacher not found." });
  }
  const conflict = await findConflict(item.toObject(), item._id);
  if (conflict) return res.status(409).json({ success: false, message: `Timetable conflict: ${conflict}` });
  await item.save();
  return res.json({ success: true, item });
});

const deleteTimetable = wrap(async (req, res) => {
  const item = await Timetable.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: "Timetable entry not found." });
  return res.json({ success: true, message: "Timetable entry deleted." });
});

module.exports = { getConfig, saveConfig, getTimetable, createTimetable, updateTimetable, deleteTimetable };
