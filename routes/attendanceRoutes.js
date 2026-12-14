const router = require("express").Router();
const c = require("../controllers/attendanceController");
const validate = require("../middleware/validate");
const { sessionAuth, allowRoles, staffOnly } = require("../middleware/auth");
const { ROLES } = require("../utils/constants");
const { idParam, attendanceRules, bulkAttendanceRules } = require("../validators");

router.use(sessionAuth);

router.post("/", staffOnly, attendanceRules, validate, c.markAttendance);
router.post("/bulk", staffOnly, bulkAttendanceRules, validate, c.markBulkAttendance);
router.get("/", staffOnly, c.listAttendance);
router.get("/my", allowRoles(ROLES.STUDENT), c.listAttendance);
router.get("/student/:studentId", staffOnly, idParam("studentId"), validate, c.listAttendance);

module.exports = router;
