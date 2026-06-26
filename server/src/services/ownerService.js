const prisma = require("../config/prisma");

const getAllOwners = async () => {
  return prisma.ownerProfile.findMany({
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      pets: {
        select: {
          id: true,
          name: true,
          species: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

module.exports = {
  getAllOwners,
};