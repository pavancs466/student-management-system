const router = require("express").Router();
const { getDashboard } = require("../controllers/dashboardController");
const { sessionAuth } = require("../middleware/auth");

router.get("/", sessionAuth, getDashboard);

module.exports = router;
