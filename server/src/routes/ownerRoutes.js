const express = require("express");
const ownerController = require("../controllers/ownerController");
const { protect, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", authorize("ADMIN", "RECEPTION"), ownerController.getAllOwners);

module.exports = router;