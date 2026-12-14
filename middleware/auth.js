const { ROLES } = require("../utils/constants");

function sessionAuth(req, res, next) {
  if (!(req.isAuthenticated && req.isAuthenticated())) {
    return res.status(401).json({ success: false, message: "Please sign in." });
  }
  // Accounts with a temporary password may only use the auth endpoints until they change it.
  if (req.user.mustChangePassword && !req.originalUrl.startsWith("/api/auth/")) {
    return res.status(403).json({
      success: false,
      code: "PASSWORD_CHANGE_REQUIRED",
      message: "You must change your temporary password before continuing."
    });
  }
  return next();
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You do not have permission." });
    }
    return next();
  };
}

const adminOnly = allowRoles(ROLES.ADMIN);
const staffOnly = allowRoles(ROLES.ADMIN, ROLES.TEACHER);

module.exports = { sessionAuth, allowRoles, adminOnly, staffOnly };
