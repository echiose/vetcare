const clinicSettingsService = require("../services/clinicSettingsService");

const getClinicSettings = async (req, res, next) => {
  try {
    const settings = await clinicSettingsService.getClinicSettings();

    res.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

const updateClinicSettings = async (req, res, next) => {
  try {
    const settings = await clinicSettingsService.updateClinicSettings(
      req.user,
      req.body
    );

    res.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getClinicSettings,
  updateClinicSettings,
};