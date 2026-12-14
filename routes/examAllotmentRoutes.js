const router = require("express").Router();
const c = require("../controllers/examAllotmentController");
const validate = require("../middleware/validate");
const { sessionAuth, adminOnly } = require("../middleware/auth");
const { idParam, examCreateRules, examUpdateRules, autoAllotRules } = require("../validators");

router.use(sessionAuth);

router.get("/", c.listAllotments);
router.post("/auto-allot", adminOnly, autoAllotRules, validate, c.autoAllocate);
router.post("/", adminOnly, examCreateRules, validate, c.createAllotment);
router.put("/:id", adminOnly, idParam(), examUpdateRules, validate, c.updateAllotment);
router.delete("/:id", adminOnly, idParam(), validate, c.deleteAllotment);

module.exports = router;
