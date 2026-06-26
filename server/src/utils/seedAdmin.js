require("dotenv").config();

const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");

const createAdmin = async () => {
  const email = process.env.ADMIN_EMAIL || "admin@vetcare.com";
  const password = process.env.ADMIN_PASSWORD || "admin123";
  const name = process.env.ADMIN_NAME || "VetCare Admin";

  const existingAdmin = await prisma.user.findUnique({
    where: { email },
  });

  if (existingAdmin) {
    console.log("Admin already exists:", email);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
  });

  console.log("Admin created successfully:");
  console.log("Email:", admin.email);
  console.log("Password:", password);
};

createAdmin()
  .catch((error) => {
    console.error("Error creating admin:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });