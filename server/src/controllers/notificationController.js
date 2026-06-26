const notificationService = require("../services/notificationService");

const getAllNotifications = async (req, res) => {
  try {
    const notifications = await notificationService.getAllNotifications();

    return res.status(200).json({
      message: "Notifications fetched successfully",
      data: notifications,
    });
  } catch (error) {
    return res.status(500).json({// 500 Internal Server Error if something goes wrong
      message: error.message,
    });
  }
};

const getMyNotifications = async (req, res) => {
  try {
    const notifications = await notificationService.getMyNotifications(req.user);

    return res.status(200).json({
      message: "My notifications fetched successfully",
      data: notifications,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

const sendTestEmail = async (req, res) => {
  try {
    const { email } = req.body;

    const result = await notificationService.sendTestEmail(email);

    return res.status(200).json({
      message: "Test email processed successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

module.exports = {
  getAllNotifications,
  getMyNotifications,
  sendTestEmail,
};