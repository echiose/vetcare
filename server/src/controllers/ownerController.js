const ownerService = require("../services/ownerService");

const getAllOwners = async (req, res) => {
  try {
    const owners = await ownerService.getAllOwners();

    return res.status(200).json({
      message: "Owners fetched successfully",
      data: owners,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  getAllOwners,
};