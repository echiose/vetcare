const appointmentService = require("../services/appointmentService");

const getAllAppointments = async (req, res) => {
  try {
    const appointments = await appointmentService.getAllAppointments(
      req.user,
      req.query
    );

    return res.status(200).json({
      message: "Appointments fetched successfully",
      data: appointments,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;

    const appointment = await appointmentService.getAppointmentById(id, req.user);

    return res.status(200).json({
      message: "Appointment fetched successfully",
      data: appointment,
    });
  } catch (error) {
    return res.status(404).json({ // 404 Not Found if appointment doesn't exist or user doesn't have access
      message: error.message,
    });
  }
};

const createAppointment = async (req, res) => {
  try {
    const appointment = await appointmentService.createAppointment(
      req.user,
      req.body
    );

    return res.status(201).json({
      message: "Appointment created successfully",
      data: appointment,
    });
  } catch (error) {
    return res.status(400).json({// 400 Bad Request if validation fails or something goes wrong
      message: error.message,
      alternativeSlots: error.alternativeSlots || [],
    });
  }
};

const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    const appointment = await appointmentService.updateAppointment(
      id,
      req.user,
      req.body
    );

    return res.status(200).json({
      message: "Appointment updated successfully",
      data: appointment,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
      alternativeSlots: error.alternativeSlots || [],
    });
  }
};

const updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, cancellationReason, roomId } = req.body;

    if (!status) {
      return res.status(400).json({
        message: "Status is required",
      });
    }

    const appointment = await appointmentService.updateAppointmentStatus(
      id,
      req.user,
      status,
      cancellationReason,
      roomId
    );

    return res.status(200).json({
      message: "Appointment status updated successfully",
      data: appointment,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { cancellationReason } = req.body;

    const appointment = await appointmentService.cancelAppointment(
      id,
      req.user,
      cancellationReason
    );

    return res.status(200).json({
      message: "Appointment cancelled successfully",
      data: appointment,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const getFreeSlots = async (req, res) => {
  try {
    const slots = await appointmentService.getFreeSlots(req.query);

    return res.status(200).json({
      message: "Free slots fetched successfully",
      data: slots,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

module.exports = {
  getAllAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  cancelAppointment,
  getFreeSlots,
};