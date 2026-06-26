const prisma = require("../config/prisma");

const getAllDoctors = async () => {
  return prisma.doctorProfile.findMany({
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          isActive: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

module.exports = {
  getAllDoctors,
};