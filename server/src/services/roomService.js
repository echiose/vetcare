const prisma = require("../config/prisma");

const getAllRooms = async () => {
  return prisma.room.findMany({
    orderBy: {
      name: "asc",
    },
  });
};

const createRoom = async ({ name, description }) => {
  if (!name || !name.trim()) {
    throw new Error("Room name is required");
  }

  return prisma.room.create({
    data: {
      name: name.trim(),
      description: description?.trim()||null,
      isActive: true,
    },
  });
};

const updateRoom = async (id, { name, description }) => {
  if (!name || !name.trim()) {
    throw new Error("Room name is required");
  }

  const existingRoom = await prisma.room.findUnique({
    where: { id },
  });

  if (!existingRoom) {
    throw new Error("Room not found");
  }

  return prisma.room.update({
    where: { id },
    data: {
      name: name.trim(),
      description: description?.trim()||null,
    },
  });
};

const toggleRoomStatus = async (id) => {
  const existingRoom = await prisma.room.findUnique({
    where: { id },
  });

  if (!existingRoom) {
    throw new Error("Room not found");
  }

  return prisma.room.update({
    where: { id },
    data: {
      isActive: !existingRoom.isActive,
    },
  });
};

module.exports = {
  getAllRooms,
  createRoom,
  updateRoom,
  toggleRoomStatus,
};