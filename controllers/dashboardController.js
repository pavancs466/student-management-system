const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const Timetable = require("../models/Timetable");
const Attendance = require("../models/Attendance");
const Mark = require("../models/Mark");
const Exam = require("../models/ExamAllotment");
const wrap = require("../utils/asyncHandler");
const { ROLES } = require("../utils/constants");
const { dayStart } = require("../utils/helpers");
const { teacherDepartment } = require("../utils/scope");

const stat = (label, value, hint) => ({ label, value, hint });
const formatDate = (d) => d.toISOString().slice(0, 10);

async function adminStats() {
  const [students, teachers, timetable, allotments] = await Promise.all([
    Student.countDocuments(),
    Teacher.countDocuments(),
    Timetable.countDocuments(),
    Exam.countDocuments()
  ]);
  return [
    stat("Students", students),
    stat("Teachers", teachers),
    stat("Timetable entries", timetable),
    stat("Exam seat allotments", allotments)
  ];
}

async function teacherStats(user) {
  const department = await teacherDepartment(user);
  const today = dayStart();
  const [students, sessions, marked] = await Promise.all([
    department ? Student.countDocuments({ department }) : 0,
    user.teacherId ? Timetable.countDocuments({ teacher: user.teacherId }) : 0,
    department ? Attendance.countDocuments({ date: today, markedBy: user._id }) : 0
  ]);
  return [
    stat("Students in my department", students, department || undefined),
    stat("My weekly sessions", sessions),
    stat("Attendance marked today", marked)
  ];
}

async function studentStats(user) {
  if (!user.studentId) return [stat("Profile", "Not linked", "Ask the admin to link your account.")];
  const [total, present, marks, nextExam] = await Promise.all([
    Attendance.countDocuments({ student: user.studentId }),
    Attendance.countDocuments({ student: user.studentId, status: "Present" }),
    Mark.aggregate([
      { $match: { student: user.studentId } },
      { $group: { _id: null, obtained: { $sum: "$marksObtained" }, maximum: { $sum: "$maximumMarks" } } }
    ]),
    Exam.findOne({ student: user.studentId, examDate: { $gte: dayStart() } }).sort({ examDate: 1, startTime: 1 })
  ]);
  const attendance = total ? `${Math.round((present / total) * 1000) / 10}%` : "No records";
  const average = marks[0]?.maximum ? `${Math.round((marks[0].obtained / marks[0].maximum) * 1000) / 10}%` : "No marks yet";
  return [
    stat("Attendance", attendance, total ? `${present} of ${total} days present` : undefined),
    stat("Average marks", average),
    nextExam
      ? stat("Next exam", `${nextExam.examName} · ${nextExam.subject}`, `${formatDate(nextExam.examDate)} ${nextExam.startTime} · Room ${nextExam.roomNumber}, seat ${nextExam.seatNumber}`)
      : stat("Next exam", "None scheduled")
  ];
}

const getDashboard = wrap(async (req, res) => {
  const { role } = req.user;
  let stats = [];
  if (role === ROLES.ADMIN) stats = await adminStats();
  else if (role === ROLES.TEACHER) stats = await teacherStats(req.user);
  else if (role === ROLES.STUDENT) stats = await studentStats(req.user);
  res.json({ success: true, role, stats });
});

module.exports = { getDashboard };
