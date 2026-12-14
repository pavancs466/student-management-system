const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const wrap = require("../utils/asyncHandler");
const { ROLES, OBJECT_ID_RE } = require("../utils/constants");
const { dayStart, paginate, str } = require("../utils/helpers");
const { canAccessStudent, visibleStudentIds, studentFilterFor } = require("../utils/scope");

function resolveDate(input) {
  return dayStart(input || undefined);
}

const markAttendance = wrap(async (req, res) => {
  const { student, status } = req.body;
  const date = resolveDate(req.body.date);
  if (!date) return res.status(400).json({ success: false, message: "Date is invalid." });
  if (!(await canAccessStudent(req.user, student))) {
    return res.status(403).json({ success: false, message: "You cannot mark attendance for this student." });
  }

  const record = await Attendance.findOneAndUpdate(
    { student, date },
    { status, markedBy: req.user._id },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return res.status(201).json({ success: true, message: "Attendance saved.", attendance: record });
});

const markBulkAttendance = wrap(async (req, res) => {
  const date = resolveDate(req.body.date);
  if (!date) return res.status(400).json({ success: false, message: "Date is invalid." });

  // last entry wins when a student appears twice
  const byStudent = new Map(req.body.records.map((r) => [r.student, r.status]));
  const ids = [...byStudent.keys()];

  const scope = await studentFilterFor(req.user);
  const allowed = scope ? await Student.find({ ...scope, _id: { $in: ids } }).distinct("_id") : [];
  if (allowed.length !== ids.length) {
    return res.status(403).json({ success: false, message: "Some students are outside your access." });
  }

  await Attendance.bulkWrite(
    ids.map((student) => ({
      updateOne: {
        filter: { student, date },
        update: { $set: { status: byStudent.get(student), markedBy: req.user._id } },
        upsert: true
      }
    })),
    { ordered: false }
  );
  return res.status(201).json({ success: true, message: `Attendance saved for ${ids.length} students.`, count: ids.length });
});

const listAttendance = wrap(async (req, res) => {
  const filter = {};
  const requestedStudent = req.params.studentId || str(req.query.studentId);

  if (req.user.role === ROLES.STUDENT) {
    if (!req.user.studentId) {
      return res.status(404).json({ success: false, message: "Student profile not linked." });
    }
    filter.student = req.user.studentId;
  } else {
    if (requestedStudent) {
      if (!OBJECT_ID_RE.test(requestedStudent) || !(await canAccessStudent(req.user, requestedStudent))) {
        return res.status(404).json({ success: false, message: "Student not found." });
      }
      filter.student = requestedStudent;
    } else if (req.user.role === ROLES.TEACHER) {
      filter.student = { $in: await visibleStudentIds(req.user) };
    }
  }

  const dateText = str(req.query.date);
  if (dateText) {
    const date = dayStart(dateText);
    if (!date) return res.status(400).json({ success: false, message: "Date is invalid." });
    filter.date = date;
  }
  if (["Present", "Absent"].includes(str(req.query.status))) filter.status = req.query.status;

  const { page, limit, skip } = paginate(req.query, { defaultLimit: 50, maxLimit: 500 });
  const [records, total] = await Promise.all([
    Attendance.find(filter).populate("student", "name usn").sort({ date: -1 }).skip(skip).limit(limit),
    Attendance.countDocuments(filter)
  ]);

  // Attendance percentage when the list belongs to a single student
  let summary = null;
  if (filter.student && !filter.student.$in) {
    const base = { student: filter.student };
    const [all, present] = await Promise.all([
      Attendance.countDocuments(base),
      Attendance.countDocuments({ ...base, status: "Present" })
    ]);
    summary = { total: all, present, percentage: all ? Math.round((present / all) * 1000) / 10 : null };
  }

  return res.json({
    success: true,
    count: records.length,
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
    summary,
    attendance: records
  });
});

module.exports = { markAttendance, markBulkAttendance, listAttendance };
