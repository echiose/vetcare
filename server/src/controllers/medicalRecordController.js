const medicalRecordService = require("../services/medicalRecordService");

const getMedicalRecordsByPet = async (req, res) => {
  try {
    const { petId } = req.params; // as params in url 

    const records = await medicalRecordService.getMedicalRecordsByPet(
      petId,
      req.user
    );

    return res.status(200).json({
      message: "Medical records fetched successfully",
      data: records,
    });
  } catch (error) {
    return res.status(403).json({ // 403 Forbidden
      message: error.message,
    });
  }
};

const getPetTimeline = async (req, res) => {
  try {
    const { petId } = req.params;

    const timeline = await medicalRecordService.getPetTimeline(
      petId,
      req.user
    );

    return res.status(200).json({
      message: "Pet timeline fetched successfully",
      data: timeline,
    });
  } catch (error) {
    return res.status(403).json({
      message: error.message,
    });
  }
};

const getMedicalRecordById = async (req, res) => {
  try {
    const { id } = req.params;

    const record = await medicalRecordService.getMedicalRecordById(
      id,
      req.user
    );

    return res.status(200).json({ 
      message: "Medical record fetched successfully",
      data: record,
    });
  } catch (error) {
    return res.status(404).json({ // 404 Not Found
      message: error.message,
    });
  }
};

const createMedicalRecord = async (req, res) => {
  try {
    const record = await medicalRecordService.createMedicalRecord(
      req.user,
      req.body
    );

    return res.status(201).json({
      message: "Medical record created successfully", // 201 Created
      data: record,
    });
  } catch (error) {
    return res.status(400).json({ // 400 Bad Request
      message: error.message,
    });
  }
};

const updateMedicalRecord = async (req, res) => {
  try {
    const { id } = req.params;

    const record = await medicalRecordService.updateMedicalRecord(
      id,
      req.user,
      req.body
    );

    return res.status(200).json({
      message: "Medical record updated successfully",
      data: record,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const addPrescription = async (req, res) => {
  try {
    const { id } = req.params;

    const prescription = await medicalRecordService.addPrescription(
      id,
      req.user,
      req.body
    );

    return res.status(201).json({
      message: "Prescription added successfully",
      data: prescription,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const addAttachments = async (req, res) => {
  try {
    const { id } = req.params;

    const attachments = await medicalRecordService.addAttachments(
      id,
      req.user,
      req.files
    );

    return res.status(201).json({
      message: "Attachments uploaded successfully",
      data: attachments,
    });
  } catch (error) {
    medicalRecordService.removeUploadedFiles(req.files);

    return res.status(400).json({
      message: error.message,
    });
  }
};

module.exports = {
  getMedicalRecordsByPet,
  getPetTimeline,
  getMedicalRecordById,
  createMedicalRecord,
  updateMedicalRecord,
  addPrescription,
  addAttachments,
};