const express = require("express");
const appointmentController = require("../controllers/appointmentController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", appointmentController.getAllAppointments);
//route to get free slots should be defined before the route with :id parameter, otherwise "free-slots" will be treated as an id 
// Specific routes before dynamic routes
router.get("/free-slots", appointmentController.getFreeSlots);
router.post("/", appointmentController.createAppointment);

router.get("/:id", appointmentController.getAppointmentById);
router.put("/:id", appointmentController.updateAppointment);
router.patch("/:id/status", appointmentController.updateAppointmentStatus);
router.delete("/:id", appointmentController.cancelAppointment);

module.exports = router;