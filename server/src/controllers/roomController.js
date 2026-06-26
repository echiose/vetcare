const roomService = require("../services/roomService");

const getAllRooms = async (req, res) => {
  try {
    const rooms = await roomService.getAllRooms();

    return res.status(200).json({
      message: "Rooms fetched successfully",
      data: rooms,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

const createRoom = async (req, res) => {
  try {
    const room = await roomService.createRoom(req.body);

    return res.status(201).json({
      message: "Room created successfully",
      data: room,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const updateRoom = async (req, res) => {
  try {
    const room = await roomService.updateRoom(req.params.id, req.body);

    return res.status(200).json({
      message: "Room updated successfully",
      data: room,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const toggleRoomStatus = async (req, res) => {
  try {
    const room = await roomService.toggleRoomStatus(req.params.id);

    return res.status(200).json({
      message: room.isActive
        ? "Room activated successfully"
        : "Room deactivated successfully",
      data: room,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

module.exports = {
  getAllRooms,
  createRoom,
  updateRoom,
  toggleRoomStatus,
};