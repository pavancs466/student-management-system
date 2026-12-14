const router = require("express").Router();
const c = require("../controllers/studentController");
const validate = require("../middleware/validate");
const { sessionAuth, allowRoles, adminOnly, staffOnly } = require("../middleware/auth");
const { ROLES } = require("../utils/constants");
const { idParam, studentCreateRules, studentUpdateRules } = require("../validators");

router.use(sessionAuth);

router.get("/me", allowRoles(ROLES.STUDENT), c.myProfile);
router.get("/", staffOnly, c.listStudents);
router.get("/:id", staffOnly, idParam(), validate, c.getStudent);
router.post("/", adminOnly, studentCreateRules, validate, c.createStudent);
router.put("/:id", adminOnly, idParam(), studentUpdateRules, validate, c.updateStudent);
router.post("/:id/reset-password", adminOnly, idParam(), validate, c.resetStudentPassword);
router.delete("/:id", adminOnly, idParam(), validate, c.deleteStudent);

module.exports = router;
