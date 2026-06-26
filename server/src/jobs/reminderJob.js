const cron = require("node-cron");
const prisma = require("../config/prisma");
const notificationService = require("../services/notificationService");

const getDateRange = (hoursFromNowStart, hoursFromNowEnd) => {
  const now = new Date();

  const start = new Date(now.getTime() + hoursFromNowStart * 60 * 60 * 1000);
  const end = new Date(now.getTime() + hoursFromNowEnd * 60 * 60 * 1000);

  return { start, end };
};

const sendAppointmentReminders = async () => {
  const { start, end } = getDateRange(24, 25);

  const appointments = await prisma.appointment.findMany({
    where: {
      status: {
        in: ["REQUESTED", "CONFIRMED"],
      },
      startTime: {
        gte: start,
        lte: end,
      },
    },
  });

  for (const appointment of appointments) {
    try {
      await notificationService.sendAppointmentReminder(appointment.id);
    } catch (error) {
      console.error("Appointment reminder error:", error.message);
    }
  }
};

const sendFollowUpReminders = async () => { // 
  const { start, end } = getDateRange(24, 25);

  const medicalRecords = await prisma.medicalRecord.findMany({
    where: {
      followUpRequired: true,
      followUpDate: {
        gte: start,
        lte: end,
      },
    },
    include: {
      pet: {
        include: {
          owner: {
            include: {
              user: true,
            },
          },
        },
      },
    },
  });

  for (const record of medicalRecords) {
    try {// Check if a reminder has already been sent
      const existingReminder = await prisma.notificationLog.findFirst({ 
        where: {
          ownerId: record.pet.ownerId,
          type: "FOLLOW_UP_REMINDER",
          status: "SENT",
          scheduledAt: record.followUpDate,
        },
      });

      if (existingReminder) {
        continue;
      }

      await notificationService.createAndSendNotification({
        ownerId: record.pet.ownerId,
        appointmentId: record.appointmentId,
        type: "FOLLOW_UP_REMINDER",
        recipientEmail: record.pet.owner.user.email,
        subject: "VetCare follow-up reminder",
        body: `
Hello ${record.pet.owner.user.name},

This is a reminder for a follow-up examination.

Pet: ${record.pet.name}
Follow-up date: ${new Date(record.followUpDate).toLocaleString()}

Thank you,
VetCare
`,
        scheduledAt: record.followUpDate,
      });
    } catch (error) {
      console.error("Follow-up reminder error:", error.message);
    }
  }
};

const sendVaccineReminders = async () => {
  const { start, end } = getDateRange(24, 25);

  const vaccinations = await prisma.vaccination.findMany({
    where: {
      nextDueDate: {
        gte: start,
        lte: end,
      },
    },
    include: {
      pet: {
        include: {
          owner: {
            include: {
              user: true,
            },
          },
        },
      },
    },
  });

  for (const vaccination of vaccinations) {
    try {
      const existingReminder = await prisma.notificationLog.findFirst({
        where: {
          ownerId: vaccination.pet.ownerId,
          type: "VACCINE_REMINDER",
          status: "SENT",
          scheduledAt: vaccination.nextDueDate,
        },
      });

      if (existingReminder) {
        continue;
      }

      await notificationService.createAndSendNotification({
        ownerId: vaccination.pet.ownerId,
        type: "VACCINE_REMINDER",
        recipientEmail: vaccination.pet.owner.user.email,
        subject: "VetCare vaccine reminder",
        body: `
Hello ${vaccination.pet.owner.user.name},

This is a reminder that it is time for vaccination.

Pet: ${vaccination.pet.name}
Vaccine: ${vaccination.vaccineName}
Due date: ${new Date(vaccination.nextDueDate).toLocaleString()}

Thank you,
VetCare
`,
        scheduledAt: vaccination.nextDueDate,
      });
    } catch (error) {
      console.error("Vaccine reminder error:", error.message);
    }
  }
};


//start cron job and Schedule the job to run every hour
const startReminderJob = () => {
  cron.schedule("0 * * * *", async () => {
    console.log("Running VetCare reminder job...");

    await sendAppointmentReminders();
    await sendFollowUpReminders();
    await sendVaccineReminders();

    console.log("VetCare reminder job finished.");
  });
};

module.exports = {
  startReminderJob,
  sendAppointmentReminders,
  sendFollowUpReminders,
  sendVaccineReminders,
};