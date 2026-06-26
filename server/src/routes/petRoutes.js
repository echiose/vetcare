const express = require("express");
const petController = require("../controllers/petController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect); // All pet routes require authentication

router.get("/", petController.getAllPets);
router.post("/", petController.createPet);

router.get("/:id", petController.getPetById);
router.put("/:id", petController.updatePet);
router.delete("/:id", petController.deletePet);

router.post("/:id/vaccinations", petController.addVaccination);
router.post("/:id/allergies", petController.addAllergy);

module.exports = router;