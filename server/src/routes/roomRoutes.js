const express = require("express");
const roomController = require("../controllers/roomController");
const { protect, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", roomController.getAllRooms);

router.post("/", authorize("ADMIN"), roomController.createRoom);

router.put("/:id", authorize("ADMIN"), roomController.updateRoom);

router.patch("/:id/status", authorize("ADMIN"), roomController.toggleRoomStatus);

module.exports = router;