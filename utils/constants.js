const ROLES = Object.freeze({ ADMIN: "admin", TEACHER: "teacher", STUDENT: "student" });
const DAYS = Object.freeze(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
const ATTENDANCE_STATUS = Object.freeze(["Present", "Absent"]);
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/; // 24-hour "HH:MM"
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;
const ACADEMIC_YEAR_RE = /^\d{4}-\d{2}$/; // e.g. 2026-27

module.exports = { ROLES, DAYS, ATTENDANCE_STATUS, TIME_RE, OBJECT_ID_RE, ACADEMIC_YEAR_RE };
