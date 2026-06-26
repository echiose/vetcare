const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");

const allowedRoles = ["ADMIN", "DOCTOR", "RECEPTION", "CLIENT"];

const userSelect = { // fields to select when fetching user data (exclude passwordHash)
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  ownerProfile: true,
  doctorProfile: true,
};

const getAllUsers = async () => {
  return prisma.user.findMany({
    select: userSelect,
    orderBy: {
      createdAt: "desc",
    },
  });
};

const getUserById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user;
};

const createUser = async ({
  name,
  email,
  password,
  phone,
  role,
  address,
  specialization,
  description,
}) => {
  if (!allowedRoles.includes(role)) {
    throw new Error("Invalid user role");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("User with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const data = {
    name,
    email,
    passwordHash,
    phone,
    role,
    isActive: true,
  };

  if (role === "CLIENT") {
    data.ownerProfile = {
      create: {
        address,
      },
    };
  }

  if (role === "DOCTOR") {
    data.doctorProfile = {
      create: {
        specialization,
        description,
      },
    };
  }

  return prisma.user.create({
    data,
    select: userSelect,
  });
};

const updateUser = async (id, { name, email, phone, address, specialization, description }) => {
  const existingUser = await prisma.user.findUnique({
    where: { id },
    include: {
      ownerProfile: true,
      doctorProfile: true,
    },
  });

  if (!existingUser) {
    throw new Error("User not found");
  }

  if (email && email !== existingUser.email) {
    const emailTaken = await prisma.user.findUnique({
      where: { email },
    });

    if (emailTaken) {
      throw new Error("Email is already used by another user");
    }
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: {
      name,
      email,
      phone,
    },
    select: userSelect,
  });

  if (existingUser.role === "CLIENT" && existingUser.ownerProfile) {
    await prisma.ownerProfile.update({
      where: { userId: id },
      data: {
        address,
      },
    });
  }

  if (existingUser.role === "DOCTOR" && existingUser.doctorProfile) {
    await prisma.doctorProfile.update({
      where: { userId: id },
      data: {
        specialization,
        description,
      },
    });
  }

  return getUserById(updatedUser.id);
};

const updateUserStatus = async (id, isActive) => {
  const existingUser = await prisma.user.findUnique({
    where: { id },
  });

  if (!existingUser) {
    throw new Error("User not found");
  }

  return prisma.user.update({
    where: { id },
    data: {
      isActive,
    },
    select: userSelect,
  });
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
};