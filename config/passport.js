const passport = require("passport");
const bcrypt = require("bcryptjs");
const LocalStrategy = require("passport-local").Strategy;
const User = require("../models/User");

// Compared against when the email is unknown so that "no such user" and "wrong password"
// take about the same time (prevents user enumeration through response timing).
const DUMMY_HASH = bcrypt.hashSync("timing-attack-protection", 12);
const INVALID = { message: "Invalid email or password." };

module.exports = function configurePassport() {
  passport.use(
    "local",
    new LocalStrategy({ usernameField: "email", passwordField: "password" }, async (email, password, done) => {
      try {
        if (typeof email !== "string" || typeof password !== "string") return done(null, false, INVALID);
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
        if (!user) {
          await bcrypt.compare(password, DUMMY_HASH);
          return done(null, false, INVALID);
        }
        const valid = await user.comparePassword(password);
        return valid ? done(null, user) : done(null, false, INVALID);
      } catch (error) {
        return done(error);
      }
    })
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id).select("-password");
      done(null, user || false);
    } catch (error) {
      done(error);
    }
  });
};
