const express = require("express");
const notificationController = require("../controllers/notificationController");
const { protect, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/my", notificationController.getMyNotifications);

router.get(
  "/",
  authorize("ADMIN"),
  notificationController.getAllNotifications
);

router.post(
  "/test-email",
  authorize("ADMIN"),
  notificationController.sendTestEmail
);

module.exports = router;