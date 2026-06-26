const prisma = require("../config/prisma");
const emailService = require("./emailService");

const formatDateTime = (value) => {
  return new Date(value).toLocaleString("bg-BG", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getOwnerEmail = async (ownerId) => {
  const owner = await prisma.ownerProfile.findUnique({
    where: { id: ownerId },
    include: {
      user: true,
    },
  });

  if (!owner || !owner.user.email) {
    throw new Error("Owner email not found");
  }

  return owner.user.email;
};

const createNotificationLog = async ({
  ownerId,
  appointmentId,
  type,
  recipientEmail,
  subject,
  body,
  scheduledAt,
}) => {
  return prisma.notificationLog.create({
    data: {
      ownerId,
      appointmentId,
      type,
      recipientEmail,
      subject,
      body,
      scheduledAt: scheduledAt || null,
      status: "PENDING",
    },
  });
};

const sendNotificationLog = async (notificationId) => { // send the email for the given notification log ID and update the log status accordingly
  const notification = await prisma.notificationLog.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new Error("Notification not found");
  }

  try {
    await emailService.sendEmail({
      to: notification.recipientEmail,
      subject: notification.subject,
      body: notification.body,
    });

    return prisma.notificationLog.update({
      where: { id: notificationId },
      data: {
        status: "SENT",
        sentAt: new Date(),
        errorMessage: null,
      },
    });
  } catch (error) {
    return prisma.notificationLog.update({
      where: { id: notificationId },
      data: {
        status: "FAILED",
        errorMessage: error.message,
      },
    });
  }
};

const createAndSendNotification = async ({// helper function to create a notification log and send it immediately
  ownerId,
  appointmentId,
  type,
  recipientEmail,
  subject,
  body,
  scheduledAt,
}) => {
  const notification = await createNotificationLog({
    ownerId,
    appointmentId,
    type,
    recipientEmail,
    subject,
    body,
    scheduledAt,
  });

  return sendNotificationLog(notification.id);
};

const buildAppointmentConfirmationBody = (appointment) => {
  const ownerName = appointment.owner.user.name;
  const petName = appointment.pet.name;
  const doctorName = appointment.doctor.user.name;
  const serviceName = appointment.service.name;
  const startTime = formatDateTime(appointment.startTime);

  return `
Hello ${ownerName},

Your appointment has been scheduled successfully.

Pet: ${petName}
Doctor: ${doctorName}
Service: ${serviceName}
Date and time: ${startTime}

Thank you,
VetCare

For questions, contact us at: ${process.env.SUPPORT_EMAIL}
`;
};

const buildAppointmentCancelledBody = (appointment) => {
  const ownerName = appointment.owner.user.name;
  const petName = appointment.pet.name;
  const startTime = formatDateTime(appointment.startTime);

  return `
Hello ${ownerName},

Your appointment has been cancelled.

Pet: ${petName}
Date and time: ${startTime}

Thank you,
VetCare

For questions, contact us at: ${process.env.SUPPORT_EMAIL}
`;
};

const buildAppointmentReminderBody = (appointment) => {
  const ownerName = appointment.owner.user.name;
  const petName = appointment.pet.name;
  const doctorName = appointment.doctor.user.name;
  const startTime = formatDateTime(appointment.startTime);

  return `
Hello ${ownerName},

This is a reminder for your upcoming appointment.

Pet: ${petName}
Doctor: ${doctorName}
Date and time: ${startTime}

Thank you,
VetCare

For questions, contact us at: ${process.env.SUPPORT_EMAIL}
`;
};

const sendAppointmentConfirmation = async (appointmentId) => {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      owner: {
        include: {
          user: true,
        },
      },
      pet: true,
      doctor: {
        include: {
          user: true,
        },
      },
      service: true,
      room: true,
    },
  });

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  const recipientEmail = appointment.owner.user.email;

  return createAndSendNotification({// create a notification log, send email immediately and update log status accordingly (SENT or FAILED)
    ownerId: appointment.ownerId,
    appointmentId: appointment.id,
    type: "APPOINTMENT_CONFIRMATION", 
    recipientEmail,
    subject: "VetCare appointment confirmation",
    body: buildAppointmentConfirmationBody(appointment),
  });
};

const sendAppointmentCancelled = async (appointmentId) => {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      owner: {
        include: {
          user: true,
        },
      },
      pet: true,
      doctor: {
        include: {
          user: true,
        },
      },
      service: true,
      room: true,
    },
  });

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  const recipientEmail = appointment.owner.user.email;

  return createAndSendNotification({
    ownerId: appointment.ownerId,
    appointmentId: appointment.id,
    type: "APPOINTMENT_CANCELLED",// change it to "APPOINTMENT_CANCELLED" for better clarity
    recipientEmail,
    subject: "VetCare appointment cancelled",
    body: buildAppointmentCancelledBody(appointment),
  });
};

const sendAppointmentReminder = async (appointmentId) => {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      owner: {
        include: {
          user: true,
        },
      },
      pet: true,
      doctor: {
        include: {
          user: true,
        },
      },
      service: true,
      room: true,
    },
  });

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  const existingReminder = await prisma.notificationLog.findFirst({
    where: {
      appointmentId: appointment.id,
      type: "APPOINTMENT_REMINDER",
      status: "SENT",
    },
  });

  if (existingReminder) {
    return existingReminder;
  }

  return createAndSendNotification({
    ownerId: appointment.ownerId,
    appointmentId: appointment.id,
    type: "APPOINTMENT_REMINDER",
    recipientEmail: appointment.owner.user.email,
    subject: "VetCare appointment reminder",
    body: buildAppointmentReminderBody(appointment),
    scheduledAt: appointment.startTime,
  });
};

const getAllNotifications = async () => {
  return prisma.notificationLog.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      owner: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
      appointment: true,
    },
  });
};

const getMyNotifications = async (user) => {
  if (!user.ownerProfile) {
    return [];
  }

  return prisma.notificationLog.findMany({
    where: {
      ownerId: user.ownerProfile.id,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

const sendTestEmail = async (email) => {
  if (!email) {
    throw new Error("Email is required");
  }

  return emailService.sendEmail({
    to: email,
    subject: "VetCare test email",
    body:`
    This is a test email from VetCare.
    Thank you, 
    VetCare 
    For questions, contact us at: ${process.env.SUPPORT_EMAIL}`,
  });
};

module.exports = {
  getOwnerEmail,
  createNotificationLog,
  sendNotificationLog,
  createAndSendNotification,
  sendAppointmentConfirmation,
  sendAppointmentCancelled,
  sendAppointmentReminder,
  getAllNotifications,
  getMyNotifications,
  sendTestEmail,
};