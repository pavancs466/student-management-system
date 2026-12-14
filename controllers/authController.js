const passport = require("passport");
const User = require("../models/User");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const wrap = require("../utils/asyncHandler");
const { emailInUse } = require("../utils/accounts");

function safeUser(u) {
  return {
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    studentId: u.studentId,
    teacherId: u.teacherId,
    mustChangePassword: Boolean(u.mustChangePassword)
  };
}

function passportLogin(req, res, next) {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ success: false, message: info?.message || "Login failed." });
    return req.logIn(user, (loginErr) => {
      if (loginErr) return next(loginErr);
      return res.json({ success: true, user: safeUser(user) });
    });
  })(req, res, next);
}

function sessionLogout(req, res, next) {
  req.logout((err) => {
    if (err) return next(err);
    return req.session.destroy(() => {
      res.clearCookie("sms.sid");
      res.json({ success: true, message: "Logged out." });
    });
  });
}

function currentSession(req, res) {
  res.json({ success: true, user: safeUser(req.user) });
}

const updateProfile = wrap(async (req, res) => {
  const { name, email, phone } = req.body;
  const user = await User.findById(req.user._id);
  const newEmail = email.toLowerCase();

  if (await emailInUse(newEmail, { userId: user._id, studentId: user.studentId, teacherId: user.teacherId })) {
    return res.status(409).json({ success: false, message: "Email is already in use." });
  }

  user.name = name;
  user.email = newEmail;
  await user.save();

  if (user.studentId) {
    // Only touch the phone number when the client actually sent one
    const update = { name, email: newEmail };
    if (phone !== undefined) update.phone = phone;
    await Student.findByIdAndUpdate(user.studentId, update);
  }
  if (user.teacherId) await Teacher.findByIdAndUpdate(user.teacherId, { name, email: newEmail });

  return res.json({ success: true, user: safeUser(user) });
});

const changePassword = wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    return res.status(400).json({ success: false, message: "Current password is incorrect." });
  }
  user.password = newPassword;
  user.mustChangePassword = false;
  await user.save();
  return res.json({ success: true, message: "Password changed.", user: safeUser(user) });
});

module.exports = { passportLogin, sessionLogout, currentSession, updateProfile, changePassword };
