const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      email: user.email,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d", // Token expires in 7 days
    }
  );
};

const sanitizeUser = (user) => {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    ownerProfile: user.ownerProfile,
    doctorProfile: user.doctorProfile,
  };
};

const registerClient = async ({ name, email, password, phone, address }) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("User with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 10); // Hash the password using bcrypt with a salt rounds of 10 for secure storage in the database

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      phone,
      role: "CLIENT",
      ownerProfile: {
        create: {
          address,
        },
      },
    },
    include: {
      ownerProfile: true,
      doctorProfile: true,
    },
  });

  return {
    user: sanitizeUser(user),
  };
};

const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      ownerProfile: true,
      doctorProfile: true,
    },
  });

  if (!user) {
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    throw new Error("User account is inactive");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);// Compare the provided password with the stored password hash using bcrypt's compare function to verify if the credentials are correct during login

  if (!isPasswordValid) {
    throw new Error("Invalid email or password");
  }

  const token = generateToken(user);

  return {
    token,
    user: sanitizeUser(user),
  };
};

const updateMe = async (currentUser, data) => {
  const updateData = {
    name: data.name,
    phone: data.phone,
  };

  if (!updateData.name || !updateData.name.trim()) {
    throw new Error("Name is required");
  }

  const user = await prisma.user.update({
    where: {
      id: currentUser.id,
    },
    data: {
      name: updateData.name.trim(),
      phone: updateData.phone?.trim() || null,

      ...(currentUser.role === "CLIENT" && {
        ownerProfile: {
          upsert: {
            create: {
              address: data.address?.trim() || null,
            },
            update: {
              address: data.address?.trim() || null,
            },
          },
        },
      }),

      ...(currentUser.role === "DOCTOR" && {
        doctorProfile: {
          upsert: {
            create: {
              specialization: data.specialization?.trim() || null,
              description: data.description?.trim() || null,
            },
            update: {
              specialization: data.specialization?.trim() || null,
              description: data.description?.trim() || null,
            },
          },
        },
      }),
    },
    include: {
      ownerProfile: true,
      doctorProfile: true,
    },
  });

  return sanitizeUser(user);
};

const updateMyPassword = async (currentUser, { currentPassword, newPassword }) => {
  if (!currentPassword || !newPassword) {
    throw new Error("Current password and new password are required");
  }

  if (newPassword.length < 6) {
    throw new Error("New password must be at least 6 characters");
  }

  const user = await prisma.user.findUnique({
    where: {
      id: currentUser.id,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  const isPasswordValid = await bcrypt.compare(
    currentPassword,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new Error("Current password is incorrect");
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: {
      id: currentUser.id,
    },
    data: {
      passwordHash,
    },
  });

  return true;
};

module.exports = {
  registerClient,
  login,
  updateMe,
  updateMyPassword,
};
