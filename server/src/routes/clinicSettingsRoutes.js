const express = require("express");
const clinicSettingsController = require("../controllers/clinicSettingsController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, clinicSettingsController.getClinicSettings);
router.put("/", protect, clinicSettingsController.updateClinicSettings);

module.exports = router;