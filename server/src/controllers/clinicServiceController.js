const clinicServiceService = require("../services/clinicServiceService");

const getAllClinicServices = async (req, res) => {
  try {
    const services = await clinicServiceService.getAllClinicServices();

    return res.status(200).json({
      message: "Clinic services fetched successfully",
      data: services,
    });
  } catch (error) {
    return res.status(500).json({ // 500 Internal Server Error for unexpected errors during fetching clinic services
      message: error.message,
    });
  }
};

const createClinicService = async (req, res) => {
  try {
    const service = await clinicServiceService.createClinicService(req.body);

    return res.status(201).json({
      message: "Clinic service created successfully",
      data: service,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const updateClinicService = async (req, res) => {
  try {
    const service = await clinicServiceService.updateClinicService(
      req.params.id,
      req.body
    );

    return res.status(200).json({
      message: "Clinic service updated successfully",
      data: service,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const toggleClinicServiceStatus = async (req, res) => {
  try {
    const service = await clinicServiceService.toggleClinicServiceStatus(
      req.params.id
    );

    return res.status(200).json({
      message: service.isActive
        ? "Clinic service activated successfully"
        : "Clinic service deactivated successfully",
      data: service,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

module.exports = {
  getAllClinicServices,
  createClinicService,
  updateClinicService,
  toggleClinicServiceStatus,
};