const router = require("express").Router();
const c = require("../controllers/academicController");
const validate = require("../middleware/validate");
const { sessionAuth, adminOnly } = require("../middleware/auth");
const { idParam, configRules, timetableCreateRules, timetableUpdateRules } = require("../validators");

router.use(sessionAuth);

router.get("/rooms", c.getConfig);
router.put("/rooms", adminOnly, configRules, validate, c.saveConfig);

router.get("/timetable", c.getTimetable);
router.post("/timetable", adminOnly, timetableCreateRules, validate, c.createTimetable);
router.put("/timetable/:id", adminOnly, idParam(), timetableUpdateRules, validate, c.updateTimetable);
router.delete("/timetable/:id", adminOnly, idParam(), validate, c.deleteTimetable);

module.exports = router;
