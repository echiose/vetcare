const prisma = require("../config/prisma");

const SETTINGS_ID = "default";

const getClinicSettings = async () => {
  let settings = await prisma.clinicSettings.findUnique({
    where: {
      id: SETTINGS_ID,
    },
  });

  if (!settings) {
    settings = await prisma.clinicSettings.create({
      data: {
        id: SETTINGS_ID,
        clinicName: "VetCare",
        workStartHour: 9,
        workEndHour: 17,
        appointmentSlotMinutes: 30,
      },
    });
  }

  return settings;
};

const updateClinicSettings = async (user, data) => {
  if (user.role !== "ADMIN") {
    throw new Error("Only admin can update clinic settings");
  }

  const workStartHour = Number(data.workStartHour);
  const workEndHour = Number(data.workEndHour);
  const appointmentSlotMinutes = Number(data.appointmentSlotMinutes);

  if (workStartHour < 0 || workStartHour > 23) {
    throw new Error("Work start hour must be between 0 and 23");
  }

  if (workEndHour < 1 || workEndHour > 24) {
    throw new Error("Work end hour must be between 1 and 24");
  }

  if (workStartHour >= workEndHour) {
    throw new Error("Work start hour must be before work end hour");
  }

  if (![10, 15, 20, 30, 60].includes(appointmentSlotMinutes)) {
    throw new Error("Invalid appointment slot duration");
  }

  return prisma.clinicSettings.upsert({
    where: {
      id: "default",
    },
    update: {
      clinicName: data.clinicName,
      clinicEmail: data.clinicEmail,
      supportEmail: data.supportEmail,
      phone: data.phone,
      address: data.address,
      workStartHour,
      workEndHour,
      appointmentSlotMinutes,
    },
    create: {
      id: "default",
      clinicName: data.clinicName || "VetCare",
      clinicEmail: data.clinicEmail,
      supportEmail: data.supportEmail,
      phone: data.phone,
      address: data.address,
      workStartHour,
      workEndHour,
      appointmentSlotMinutes,
    },
  });
};

module.exports = {
  getClinicSettings,
  updateClinicSettings,
};