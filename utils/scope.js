const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const { ROLES } = require("./constants");

async function teacherDepartment(user) {
  if (!user.teacherId) return null;
  const teacher = await Teacher.findById(user.teacherId).select("department");
  return teacher ? teacher.department : null;
}

/**
 * Student filter describing which students this user may see:
 * admin -> everyone, teacher -> own department, student -> only themselves.
 * Returns null when the user can see nobody (e.g. account not linked to a profile).
 */
async function studentFilterFor(user) {
  if (user.role === ROLES.ADMIN) return {};
  if (user.role === ROLES.TEACHER) {
    const department = await teacherDepartment(user);
    return department ? { department } : null;
  }
  if (user.role === ROLES.STUDENT) return user.studentId ? { _id: user.studentId } : null;
  return null;
}

async function visibleStudentIds(user) {
  const filter = await studentFilterFor(user);
  return filter ? Student.find(filter).distinct("_id") : [];
}

async function canAccessStudent(user, studentId) {
  const filter = await studentFilterFor(user);
  if (!filter) return false;
  return Boolean(await Student.exists({ ...filter, _id: studentId }));
}

module.exports = { teacherDepartment, studentFilterFor, visibleStudentIds, canAccessStudent };
