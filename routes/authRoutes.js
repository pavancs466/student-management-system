const router = require("express").Router();
const c = require("../controllers/authController");
const validate = require("../middleware/validate");
const { sessionAuth } = require("../middleware/auth");
const { loginLimiter, passwordLimiter } = require("../middleware/rateLimit");
const { loginRules, profileRules, passwordRules } = require("../validators");

router.post("/login", loginLimiter, loginRules, validate, c.passportLogin);
router.post("/logout", sessionAuth, c.sessionLogout);
router.get("/me", sessionAuth, c.currentSession);
router.put("/profile", sessionAuth, profileRules, validate, c.updateProfile);
router.put("/password", sessionAuth, passwordLimiter, passwordRules, validate, c.changePassword);

module.exports = router;
