const express = require("express");
const medicalRecordController = require("../controllers/medicalRecordController");
const { protect } = require("../middlewares/authMiddleware");
const { uploadMedicalFiles } = require("../middlewares/uploadMiddleware");

const router = express.Router();

router.use(protect); // All routes in this router will require user to be authenticated

router.get("/pet/:petId/timeline", medicalRecordController.getPetTimeline);
router.get("/pet/:petId", medicalRecordController.getMedicalRecordsByPet);
router.post("/", medicalRecordController.createMedicalRecord);

router.get("/:id", medicalRecordController.getMedicalRecordById);
router.put("/:id", medicalRecordController.updateMedicalRecord);

router.post("/:id/prescriptions", medicalRecordController.addPrescription);

router.post(
  "/:id/attachments",
  uploadMedicalFiles, // middleware to handle file uploads
  medicalRecordController.addAttachments // controller to process the uploaded files
);

module.exports = router;