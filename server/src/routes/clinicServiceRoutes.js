const express = require("express");
const clinicServiceController = require("../controllers/clinicServiceController");
const { protect, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", clinicServiceController.getAllClinicServices);

router.post(
    "/",
    authorize("ADMIN"),
    clinicServiceController.createClinicService
);

router.put(
    "/:id",
    authorize("ADMIN"),
    clinicServiceController.updateClinicService
);

router.patch(
    "/:id/status",
    authorize("ADMIN"),
    clinicServiceController.toggleClinicServiceStatus
);

module.exports = router;