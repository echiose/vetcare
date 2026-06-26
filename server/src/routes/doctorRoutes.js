const express = require("express");
const doctorController = require("../controllers/doctorController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", doctorController.getAllDoctors);

module.exports = router;