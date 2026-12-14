const Teacher = require("../models/Teacher");
const User = require("../models/User");
const Timetable = require("../models/Timetable");
const RoomConfig = require("../models/RoomConfig");
const wrap = require("../utils/asyncHandler");
const { ROLES } = require("../utils/constants");
const { pick, escapeRegex, generatePassword } = require("../utils/helpers");
const { emailInUse, issueTemporaryPassword } = require("../utils/accounts");

const FIELDS = ["name", "email", "department", "subject"];

/** Lowest unused teacher code inside the configured range, e.g. T001. Returns null when the range is full. */
async function nextTeacherCode(skip = new Set()) {
  const cfg = await RoomConfig.findOne();
  const prefix = cfg?.teacherIdPrefix || "T";
  const start = cfg?.teacherIdStart || 1;
  const end = cfg?.teacherIdEnd || 50;
  const used = await Teacher.find({ teacherCode: { $regex: `^${escapeRegex(prefix)}` } }).select("teacherCode");
  const taken = new Set([...used.map((t) => t.teacherCode), ...skip]);
  for (let n = start; n <= end; n++) {
    const code = `${prefix}${String(n).padStart(3, "0")}`;
    if (!taken.has(code)) return code;
  }
  return null;
}

const listTeachers = wrap(async (req, res) => {
  const teachers = await Teacher.find().sort({ teacherCode: 1, name: 1 });
  res.json({ success: true, count: teachers.length, teachers });
});

const createTeacher = wrap(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (await emailInUse(data.email)) {
    return res.status(409).json({ success: false, message: "Email already exists." });
  }

  // Two admins creating teachers at the same moment can pick the same code; the unique index
  // rejects the second one, so try the next free code (up to 3 times).
  const triedCodes = new Set();
  let teacher = null;
  for (let attempt = 0; attempt < 3 && !teacher; attempt++) {
    const teacherCode = await nextTeacherCode(triedCodes);
    if (!teacherCode) {
      return res.status(400).json({ success: false, message: "Configured teacher ID range is full." });
    }
    triedCodes.add(teacherCode);
    try {
      teacher = await Teacher.create({ ...data, teacherCode });
    } catch (err) {
      const duplicateCode = err.code === 11000 && err.keyPattern && err.keyPattern.teacherCode;
      if (!duplicateCode) throw err;
    }
  }
  if (!teacher) return res.status(409).json({ success: false, message: "Could not allocate a teacher ID. Try again." });

  const temporaryPassword = generatePassword();
  try {
    await User.create({
      name: teacher.name,
      email: teacher.email,
      password: temporaryPassword,
      role: ROLES.TEACHER,
      teacherId: teacher._id,
      mustChangePassword: true
    });
  } catch (err) {
    await Teacher.findByIdAndDelete(teacher._id); // do not leave a teacher without a login
    throw err;
  }
  return res.status(201).json({ success: true, teacher, login: { email: teacher.email, temporaryPassword } });
});

const updateTeacher = wrap(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found." });

  const data = pick(req.body, FIELDS);
  const linkedUser = await User.findOne({ teacherId: teacher._id });
  if (data.email && data.email !== teacher.email) {
    const taken = await emailInUse(data.email, { userId: linkedUser?._id, teacherId: teacher._id });
    if (taken) return res.status(409).json({ success: false, message: "Email already exists." });
  }

  teacher.set(data);
  await teacher.save();
  if (linkedUser) {
    linkedUser.name = teacher.name;
    linkedUser.email = teacher.email;
    await linkedUser.save();
  }
  return res.json({ success: true, teacher });
});

const deleteTeacher = wrap(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) return res.status(404).json({ success: false, message: "Teacher not found." });
  if (await Timetable.exists({ teacher: teacher._id })) {
    return res.status(409).json({
      success: false,
      message: "This teacher still has timetable entries. Remove or reassign them first."
    });
  }
  await teacher.deleteOne();
  await User.deleteOne({ teacherId: teacher._id });
  return res.json({ success: true, message: "Teacher and linked login deleted." });
});

const resetTeacherPassword = wrap(async (req, res) => {
  const user = await User.findOne({ teacherId: req.params.id });
  const login = user && (await issueTemporaryPassword(user._id));
  if (!login) return res.status(404).json({ success: false, message: "Login for this teacher not found." });
  return res.json({ success: true, login });
});

module.exports = { listTeachers, createTeacher, updateTeacher, deleteTeacher, resetTeacherPassword };
