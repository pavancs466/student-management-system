const router = require("express").Router();

router.use("/auth", require("./authRoutes"));
router.use("/dashboard", require("./dashboardRoutes"));
router.use("/students", require("./studentRoutes"));
router.use("/teachers", require("./teacherRoutes"));
router.use("/attendance", require("./attendanceRoutes"));
router.use("/marks", require("./markRoutes"));
router.use("/exam-allotments", require("./examAllotmentRoutes"));
router.use("/academic", require("./academicRoutes"));

module.exports = router;
