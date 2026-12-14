const { body, param } = require("express-validator");
const { DAYS, ATTENDANCE_STATUS, TIME_RE, OBJECT_ID_RE, ACADEMIC_YEAR_RE } = require("../utils/constants");
const { floorOfRoom } = require("../utils/helpers");

/* ---------- small building blocks ---------- */
const start = (field, optional) => (optional ? body(field).optional() : body(field));

const text = (field, label, { optional = false, max = 120 } = {}) =>
  start(field, optional)
    .isString()
    .withMessage(`${label} is required.`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${label} is required.`)
    .isLength({ max })
    .withMessage(`${label} is too long.`);

const email = (optional = false) =>
  start("email", optional).isString().bail().trim().isEmail().withMessage("Enter a valid email.").toLowerCase();

const objectId = (field, label, optional = false) =>
  start(field, optional).isString().bail().matches(OBJECT_ID_RE).withMessage(`${label} is invalid.`);

const int = (field, label, { min, max, optional = false }) =>
  start(field, optional)
    .isInt({ min, max })
    .withMessage(`${label} must be between ${min} and ${max ?? "a large number"}.`)
    .toInt();

const semester = (optional = false) => int("semester", "Semester", { min: 1, max: 8, optional });

const time = (field, label, optional = false) =>
  start(field, optional).isString().bail().matches(TIME_RE).withMessage(`${label} must be in HH:MM (24-hour) format.`);

const endAfterStart = body("endTime")
  .optional()
  .custom((value, { req }) => !req.body.startTime || value > req.body.startTime)
  .withMessage("End time must be after start time.");

const phone = body("phone")
  .optional({ values: "falsy" })
  .isString()
  .bail()
  .matches(/^[0-9+\-\s]{7,15}$/)
  .withMessage("Enter a valid phone number.");

const idParam = (name = "id") => param(name).matches(OBJECT_ID_RE).withMessage("Invalid id.");

/* ---------- auth ---------- */
const loginRules = [body("email").isString().withMessage("Email is required."), body("password").isString().withMessage("Password is required.")];

const profileRules = [text("name", "Name"), email(), phone];

const passwordRules = [
  body("currentPassword").isString().notEmpty().withMessage("Current password is required."),
  body("newPassword")
    .isString()
    .bail()
    .isLength({ min: 8, max: 100 })
    .withMessage("New password must be at least 8 characters.")
    .matches(/[A-Za-z]/)
    .withMessage("New password must contain a letter.")
    .matches(/\d/)
    .withMessage("New password must contain a number.")
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage("New password must be different from the current password.")
];

/* ---------- students / teachers ---------- */
const studentFields = (optional) => [
  text("name", "Name", { optional }),
  start("usn", optional)
    .isString()
    .bail()
    .trim()
    .matches(/^[A-Za-z0-9]{5,20}$/)
    .withMessage("USN must be 5-20 letters or digits."),
  email(optional),
  text("department", "Department", { optional, max: 50 }),
  semester(optional),
  text("section", "Section", { optional: true, max: 5 }),
  body("age").optional({ values: "falsy" }).isInt({ min: 15, max: 100 }).withMessage("Age must be between 15 and 100.").toInt(),
  phone
];
const studentCreateRules = studentFields(false);
const studentUpdateRules = studentFields(true);

const teacherFields = (optional) => [
  text("name", "Name", { optional }),
  email(optional),
  text("department", "Department", { optional, max: 50 }),
  text("subject", "Subject", { optional })
];
const teacherCreateRules = teacherFields(false);
const teacherUpdateRules = teacherFields(true);

/* ---------- marks ---------- */
const markFields = (optional) => [
  objectId("student", "Student", optional),
  text("subject", "Subject", { optional }),
  text("testName", "Test name", { optional, max: 60 }),
  start("academicYear", optional).isString().bail().trim().matches(ACADEMIC_YEAR_RE).withMessage("Academic year must look like 2026-27."),
  semester(optional),
  start("marksObtained", optional).isFloat({ min: 0 }).withMessage("Marks obtained must be 0 or more.").toFloat(),
  start("maximumMarks", optional).isFloat({ min: 1 }).withMessage("Maximum marks must be at least 1.").toFloat()
];
const markCreateRules = markFields(false);
const markUpdateRules = markFields(true).filter((_, i) => i !== 0); // the student of a mark cannot be changed

/* ---------- attendance ---------- */
const attendanceRules = [
  objectId("student", "Student"),
  body("status").isIn(ATTENDANCE_STATUS).withMessage("Status must be Present or Absent."),
  body("date").optional({ values: "falsy" }).isISO8601().withMessage("Date is invalid.")
];

const bulkAttendanceRules = [
  body("date").optional({ values: "falsy" }).isISO8601().withMessage("Date is invalid."),
  body("records").isArray({ min: 1, max: 500 }).withMessage("Provide between 1 and 500 attendance records."),
  body("records.*.student").isString().bail().matches(OBJECT_ID_RE).withMessage("A student id is invalid."),
  body("records.*.status").isIn(ATTENDANCE_STATUS).withMessage("Status must be Present or Absent.")
];

/* ---------- timetable ---------- */
const timetableFields = (optional) => [
  start("academicYear", optional).isString().bail().trim().matches(ACADEMIC_YEAR_RE).withMessage("Academic year must look like 2026-27."),
  semester(optional),
  text("department", "Department", { optional, max: 50 }),
  text("section", "Section", { optional: true, max: 5 }),
  start("day", optional).isIn(DAYS).withMessage("Choose a valid day."),
  text("subject", "Subject", { optional }),
  objectId("teacher", "Teacher", optional),
  text("room", "Room", { optional, max: 30 }),
  time("startTime", "Start time", optional),
  time("endTime", "End time", optional),
  endAfterStart
];
const timetableCreateRules = timetableFields(false);
const timetableUpdateRules = timetableFields(true);

/* ---------- exams ---------- */
const examDate = (optional) => start("examDate", optional).isISO8601().withMessage("Exam date is invalid.");

const examFields = (optional) => [
  text("examName", "Exam name", { optional, max: 80 }),
  text("subject", "Subject", { optional }),
  examDate(optional),
  time("startTime", "Start time", optional),
  time("endTime", "End time", optional),
  endAfterStart,
  semester(optional),
  text("department", "Department", { optional, max: 50 }),
  text("roomNumber", "Room number", { optional, max: 30 }),
  text("building", "Building", { optional, max: 80 }),
  text("seatNumber", "Seat number", { optional, max: 10 }),
  int("floor", "Floor", { min: 1, max: 30, optional: true }),
  text("invigilator", "Invigilator", { optional: true, max: 80 }),
  text("instructions", "Instructions", { optional: true, max: 500 })
];
const examCreateRules = [...examFields(false), objectId("student", "Student")];
const examUpdateRules = examFields(true);

const autoAllotRules = [
  text("examName", "Exam name", { max: 80 }),
  text("subject", "Subject"),
  examDate(false),
  time("startTime", "Start time"),
  time("endTime", "End time"),
  endAfterStart,
  semester(),
  text("department", "Department", { max: 50 })
];

/* ---------- room configuration ---------- */
const configRules = [
  text("building", "Building", { max: 80 }),
  int("floorCount", "Number of floors", { min: 1, max: 30 }),
  int("roomStart", "First room number", { min: 1, max: 99999 }),
  int("roomEnd", "Last room number", { min: 1, max: 99999 }),
  int("studentsPerRoom", "Students per room", { min: 1, max: 500 }),
  body("teacherIdPrefix").optional().isString().bail().trim().matches(/^[A-Za-z]{1,5}$/).withMessage("Teacher ID prefix must be 1-5 letters."),
  int("teacherIdStart", "Teacher ID start", { min: 1, max: 9999 }),
  int("teacherIdEnd", "Teacher ID end", { min: 1, max: 9999 }),
  body("roomEnd").custom((value, { req }) => value >= req.body.roomStart).withMessage("Last room must not be before the first room."),
  body("teacherIdEnd").custom((value, { req }) => value >= req.body.teacherIdStart).withMessage("Teacher ID end must not be before the start."),
  body("floorCount")
    .custom((value, { req }) => floorOfRoom(req.body.roomEnd) <= value)
    .withMessage("Rooms extend beyond the configured number of floors (room 204 is on floor 2).")
];

module.exports = {
  idParam,
  loginRules,
  profileRules,
  passwordRules,
  studentCreateRules,
  studentUpdateRules,
  teacherCreateRules,
  teacherUpdateRules,
  markCreateRules,
  markUpdateRules,
  attendanceRules,
  bulkAttendanceRules,
  timetableCreateRules,
  timetableUpdateRules,
  examCreateRules,
  examUpdateRules,
  autoAllotRules,
  configRules
};
