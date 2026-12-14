const Mark = require("../models/Mark");
const Student = require("../models/Student");
const wrap = require("../utils/asyncHandler");
const { ROLES, OBJECT_ID_RE } = require("../utils/constants");
const { pick, str } = require("../utils/helpers");
const { canAccessStudent, visibleStudentIds } = require("../utils/scope");

const FIELDS = ["subject", "testName", "academicYear", "semester", "marksObtained", "maximumMarks"];

const createMark = wrap(async (req, res) => {
  const { student, marksObtained, maximumMarks } = req.body;
  if (marksObtained > maximumMarks) {
    return res.status(400).json({ success: false, message: "Marks obtained cannot exceed maximum marks." });
  }
  if (!(await Student.exists({ _id: student }))) {
    return res.status(404).json({ success: false, message: "Student not found." });
  }
  if (!(await canAccessStudent(req.user, student))) {
    return res.status(403).json({ success: false, message: "You cannot enter marks for this student." });
  }
  const mark = await Mark.create({ student, ...pick(req.body, FIELDS) });
  return res.status(201).json({ success: true, mark });
});

const updateMark = wrap(async (req, res) => {
  const mark = await Mark.findById(req.params.id);
  if (!mark || !(await canAccessStudent(req.user, mark.student))) {
    return res.status(404).json({ success: false, message: "Mark not found." });
  }
  mark.set(pick(req.body, FIELDS));
  if (mark.marksObtained > mark.maximumMarks) {
    return res.status(400).json({ success: false, message: "Marks obtained cannot exceed maximum marks." });
  }
  await mark.save();
  return res.json({ success: true, mark });
});

const deleteMark = wrap(async (req, res) => {
  const mark = await Mark.findById(req.params.id);
  if (!mark || !(await canAccessStudent(req.user, mark.student))) {
    return res.status(404).json({ success: false, message: "Mark not found." });
  }
  await mark.deleteOne();
  return res.json({ success: true, message: "Mark deleted." });
});

const listMarks = wrap(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.STUDENT) {
    if (!req.user.studentId) {
      return res.status(404).json({ success: false, message: "Student profile not linked." });
    }
    filter.student = req.user.studentId;
  } else {
    const studentId = str(req.query.studentId);
    if (studentId) {
      if (!OBJECT_ID_RE.test(studentId) || !(await canAccessStudent(req.user, studentId))) {
        return res.status(404).json({ success: false, message: "Student not found." });
      }
      filter.student = studentId;
    } else if (req.user.role === ROLES.TEACHER) {
      filter.student = { $in: await visibleStudentIds(req.user) };
    }
  }
  for (const key of ["academicYear", "testName", "subject"]) {
    const value = str(req.query[key]);
    if (value) filter[key] = value;
  }

  const marks = await Mark.find(filter)
    .populate("student", "name usn")
    .sort({ academicYear: -1, testName: 1, subject: 1 })
    .limit(1000);

  const grouped = marks.reduce((acc, m) => {
    ((acc[m.academicYear] ??= {})[m.testName] ??= []).push(m);
    return acc;
  }, {});
  return res.json({ success: true, count: marks.length, marks, grouped });
});

module.exports = { createMark, updateMark, deleteMark, listMarks };
