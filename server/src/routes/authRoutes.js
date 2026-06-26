const express = require("express");
const authController = require("../controllers/authController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);

router.get("/me", protect, authController.me);
router.put("/me", protect, authController.updateMe);
router.put("/me/password", protect, authController.updateMyPassword);

module.exports = router;