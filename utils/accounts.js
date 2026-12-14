const User = require("../models/User");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const { generatePassword } = require("./helpers");

const except = (id) => (id ? { _id: { $ne: id } } : {});

/** True when the email is used by any user, student or teacher (optionally ignoring the owner's own records). */
async function emailInUse(email, { userId, studentId, teacherId } = {}) {
  const [user, student, teacher] = await Promise.all([
    User.exists({ email, ...except(userId) }),
    Student.exists({ email, ...except(studentId) }),
    Teacher.exists({ email, ...except(teacherId) })
  ]);
  return Boolean(user || student || teacher);
}

/** Sets a new random temporary password on the user and forces a change at next login. */
async function issueTemporaryPassword(userId) {
  const user = await User.findById(userId).select("+password");
  if (!user) return null;
  const temporaryPassword = generatePassword();
  user.password = temporaryPassword;
  user.mustChangePassword = true;
  await user.save();
  return { email: user.email, temporaryPassword };
}

module.exports = { emailInUse, issueTemporaryPassword };
