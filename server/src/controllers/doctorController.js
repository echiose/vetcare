const doctorService = require("../services/doctorService");

const getAllDoctors = async (req, res) => {
  try {
    const doctors = await doctorService.getAllDoctors();

    return res.status(200).json({
      message: "Doctors fetched successfully",
      data: doctors,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  getAllDoctors,
};