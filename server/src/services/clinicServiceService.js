const prisma = require("../config/prisma");

const getAllClinicServices = async () => {
  return prisma.service.findMany({
    orderBy: {
      name: "asc",
    },
  });
};

const createClinicService = async ({
  name,
  description,
  durationMinutes,
  price,
}) => {
  if (!name || !durationMinutes || price === undefined) {
    throw new Error("Name, durationMinutes and price are required");
  }

  return prisma.service.create({
    data: {
      name,
      description,
      durationMinutes: Number(durationMinutes),
      price: Number(price),
      isActive: true,
    },
  });
};

const updateClinicService = async (
  id,
  { name, description, durationMinutes, price }
) => {
  if (!name || !durationMinutes || price === undefined) {
    throw new Error("Name, durationMinutes and price are required");
  }

  const existingService = await prisma.service.findUnique({
    where: { id },
  });

  if (!existingService) {
    throw new Error("Clinic service not found");
  }

  return prisma.service.update({
    where: { id },
    data: {
      name,
      description,
      durationMinutes: Number(durationMinutes),
      price: Number(price),
    },
  });
};

const toggleClinicServiceStatus = async (id) => {
  const existingService = await prisma.service.findUnique({
    where: { id },
  });

  if (!existingService) {
    throw new Error("Clinic service not found");
  }

  return prisma.service.update({
    where: { id },
    data: {
      isActive: !existingService.isActive,
    },
  });
};

module.exports = {
  getAllClinicServices,
  createClinicService,
  updateClinicService,
  toggleClinicServiceStatus,
};