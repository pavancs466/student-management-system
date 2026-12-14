const router = require("express").Router();
const c = require("../controllers/markController");
const validate = require("../middleware/validate");
const { sessionAuth, staffOnly } = require("../middleware/auth");
const { idParam, markCreateRules, markUpdateRules } = require("../validators");

router.use(sessionAuth);

router.get("/", c.listMarks);
router.post("/", staffOnly, markCreateRules, validate, c.createMark);
router.put("/:id", staffOnly, idParam(), markUpdateRules, validate, c.updateMark);
router.delete("/:id", staffOnly, idParam(), validate, c.deleteMark);

module.exports = router;
