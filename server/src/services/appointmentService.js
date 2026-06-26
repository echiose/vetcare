const prisma = require("../config/prisma");
const notificationService = require("./notificationService");
const clinicSettingsService = require("./clinicSettingsService");

const appointmentInclude = {
  owner: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  },
  pet: {
    include: {
      allergies: true,
      vaccinations: true,
    },
  },
  doctor: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  },
  room: true,
  service: true,
};

const allowedStatuses = ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"];

const canAccessAppointment = (user, appointment) => { // check if the user can access the appointment
  if (user.role === "ADMIN" || user.role === "RECEPTION") {
    return true;
  }

  if (user.role === "CLIENT") {
    return user.ownerProfile?.id === appointment.ownerId;
  }

  if (user.role === "DOCTOR") {
    return user.doctorProfile?.id === appointment.doctorId;
  }

  return false;
};

const getServiceById = async (serviceId) => { // check if the service exists and is active
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
  });

  if (!service || !service.isActive) {
    throw new Error("Service not found or inactive");
  }

  return service;
};

// const checkDoctorExists = async (doctorId) => { // check if the doctor exists
//   const doctor = await prisma.doctorProfile.findUnique({
//     where: { id: doctorId },
//   });

//   if (!doctor) {
//     throw new Error("Doctor not found");
//   }

//   return doctor;
// };

const checkRoomExists = async (roomId) => { // check if the room exists and is active
  const room = await prisma.room.findUnique({
    where: { id: roomId },
  });

  if (!room || !room.isActive) {
    throw new Error("Room not found or inactive");
  }

  return room;
};

const checkPetExists = async (petId) => { // check if the pet exists
  const pet = await prisma.pet.findUnique({
    where: { id: petId },
  });

  if (!pet) {
    throw new Error("Pet not found");
  }

  return pet;
};
const checkDoctorIsActive = async (doctorId) => {
  const doctor = await prisma.doctorProfile.findUnique({
    where: { id: doctorId },
    include: {
      user: true,
    },
  });

  if (!doctor || !doctor.user || !doctor.user.isActive) {
    throw new Error("Doctor not found or inactive");
  }

  return doctor;
};

const checkServiceIsActive = async (serviceId) => {
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
  });

  if (!service || !service.isActive) {
    throw new Error("Service not found or inactive");
  }

  return service;
};

// check if there is a conflicting appointment for the doctor or room at the given time
const findConflict = async ({
  doctorId,
  roomId,
  startTime,
  endTime,
  excludeAppointmentId,
}) => {
  const conflictTargets = [];

  if (doctorId) {
    conflictTargets.push({ doctorId });
  }

  if (roomId) {
    conflictTargets.push({ roomId });
  }

  if (conflictTargets.length === 0) {
    return null;
  }

  return prisma.appointment.findFirst({
    where: {
      status: {
        not: "CANCELLED",
      },
      id: excludeAppointmentId
        ? {
          not: excludeAppointmentId,
        }
        : undefined,
      AND: [
        {
          startTime: {
            lt: endTime,
          },
        },
        {
          endTime: {
            gt: startTime,
          },
        },
      ],
      OR: conflictTargets,
    },
    include: appointmentInclude,
  });
};

const hasAvailableRoom = async ({ startTime, endTime, excludeAppointmentId }) => {
  const rooms = await prisma.room.findMany({
    where: {
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  for (const room of rooms) {
    const conflict = await findConflict({
      roomId: room.id,
      startTime,
      endTime,
      excludeAppointmentId,
    });

    if (!conflict) {
      return true;
    }
  }

  return false;
};

const getDayRange = (date) => { // get the start and end of the day for the given date
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

const parseFutureAppointmentStartTime = (startTime) => {
  const parsedStartTime = new Date(startTime);

  if (Number.isNaN(parsedStartTime.getTime())) {
    throw new Error("Invalid appointment start time");
  }

  if (parsedStartTime <= new Date()) {
    throw new Error("Appointment start time must be in the future");
  }

  return parsedStartTime;
};

const getFreeSlots = async ({ doctorId, roomId, serviceId, date, limit }) => {
  if (!doctorId || !serviceId || !date) {
    throw new Error("doctorId, serviceId and date are required");
  }

  await checkDoctorIsActive(doctorId);

  if (roomId) {
    await checkRoomExists(roomId);
  }

  const service = await getServiceById(serviceId);
  const durationMinutes = service.durationMinutes;

  const { start: dayStart, end: dayEnd } = getDayRange(date);

  const clinicSettings = await clinicSettingsService.getClinicSettings();

  const clinicStart = new Date(dayStart);
  clinicStart.setHours(clinicSettings.workStartHour, 0, 0, 0);

  const clinicEnd = new Date(dayStart);
  clinicEnd.setHours(clinicSettings.workEndHour, 0, 0, 0);

  const slots = [];
  const stepMinutes = Number(clinicSettings.appointmentSlotMinutes) || 30;
  const now = new Date(); // current time to filter out past slots

  let current = new Date(clinicStart);

  while (current < clinicEnd) {
    const slotStart = new Date(current);
    const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60000);

    if (slotStart > now && slotEnd <= clinicEnd && slotEnd <= dayEnd) {
      const doctorConflict = await findConflict({
        doctorId,
        startTime: slotStart,
        endTime: slotEnd,
      });

      if (!doctorConflict) {
        let roomIsAvailable = true;

        if (roomId) {
          const roomConflict = await findConflict({
            roomId,
            startTime: slotStart,
            endTime: slotEnd,
          });

          roomIsAvailable = !roomConflict;
        } else {
          roomIsAvailable = await hasAvailableRoom({
            startTime: slotStart,
            endTime: slotEnd,
          });
        }

        if (roomIsAvailable) {
          slots.push({
            startTime: slotStart,
            endTime: slotEnd,
          });

          if (limit && slots.length >= limit) {
            break;
          }
        }
      }
    }

    current = new Date(current.getTime() + stepMinutes * 60000);
  }

  return slots;
};

const getAllAppointments = async (user, filters = {}) => {
  const where = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.date) {
    const { start, end } = getDayRange(filters.date);

    where.startTime = {
      gte: start, // greater than or equal to start of the day
      lte: end, // less than or equal to end of the day
    };
  }

  if (user.role === "CLIENT") {
    where.ownerId = user.ownerProfile?.id;
  }

  if (user.role === "DOCTOR") {
    where.doctorId = user.doctorProfile?.id;
  }

  if (user.role === "ADMIN" || user.role === "RECEPTION") {
    if (filters.doctorId) {
      where.doctorId = filters.doctorId;
    }

    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }

    if (filters.petId) {
      where.petId = filters.petId;
    }
  }

  return prisma.appointment.findMany({
    where,
    include: appointmentInclude,
    orderBy: {
      startTime: "asc",
    },
  });
};

const getAppointmentById = async (id, user) => {
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: appointmentInclude,
  });

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  if (!canAccessAppointment(user, appointment)) {
    throw new Error("Forbidden");
  }

  return appointment;
};

const createAppointment = async (user, data) => {
  const { petId, doctorId, roomId, serviceId, startTime, reason } = data;

  if (!petId || !doctorId || !serviceId || !startTime) {
    throw new Error("petId, doctorId, serviceId and startTime are required");
  }

  if (user.role === "DOCTOR") {
    throw new Error("Doctors cannot create appointments");
  }

  const pet = await checkPetExists(petId);

  if (user.role === "CLIENT" && user.ownerProfile?.id !== pet.ownerId) {
    throw new Error("Clients can create appointments only for their own pets");
  }


  await checkDoctorIsActive(doctorId);

  const isStaff = user.role === "ADMIN" || user.role === "RECEPTION";

  let finalRoomId = null;

  if (isStaff) {
    if (!roomId) {
      throw new Error("roomId is required for admin or reception");
    }

    await checkRoomExists(roomId);
    finalRoomId = roomId;
  }

  const service = await getServiceById(serviceId);

  const parsedStartTime = parseFutureAppointmentStartTime(startTime);
  const parsedEndTime = new Date(
    parsedStartTime.getTime() + service.durationMinutes * 60000
  );

  const doctorConflict = await findConflict({
    doctorId,
    startTime: parsedStartTime,
    endTime: parsedEndTime,
  });

  if (doctorConflict) {
    const alternativeSlots = await getFreeSlots({
      doctorId,
      roomId: finalRoomId,
      serviceId,
      date: parsedStartTime,
      limit: 3,
    });

    const error = new Error("Selected doctor is not available at this time");
    error.alternativeSlots = alternativeSlots;
    throw error;
  }

  if (finalRoomId) {
    const roomConflict = await findConflict({
      roomId: finalRoomId,
      startTime: parsedStartTime,
      endTime: parsedEndTime,
    });

    if (roomConflict) {
      const alternativeSlots = await getFreeSlots({
        doctorId,
        roomId: finalRoomId,
        serviceId,
        date: parsedStartTime,
        limit: 3,
      });

      const error = new Error("Selected room is not available at this time");
      error.alternativeSlots = alternativeSlots;
      throw error;
    }
  } else {
    const roomAvailable = await hasAvailableRoom({
      startTime: parsedStartTime,
      endTime: parsedEndTime,
    });

    if (!roomAvailable) {
      const error = new Error("No room is available at this time");
      error.alternativeSlots = await getFreeSlots({
        doctorId,
        serviceId,
        date: parsedStartTime,
        limit: 3,
      });
      throw error;
    }
  }

  const appointment = await prisma.appointment.create({
    data: {
      ownerId: pet.ownerId,
      petId,
      doctorId,
      roomId: finalRoomId,
      serviceId,
      startTime: parsedStartTime,
      endTime: parsedEndTime,
      status: user.role === "CLIENT" ? "REQUESTED" : "CONFIRMED",
      reason,
    },
    include: appointmentInclude,
  });

  try {
    await notificationService.sendAppointmentConfirmation(appointment.id);
  } catch (error) {
    console.error("Appointment confirmation email error:", error.message);
  }

  return appointment;
};

const updateAppointment = async (id, user, data) => {
  if (user.role !== "ADMIN" && user.role !== "RECEPTION") {
    throw new Error("Only admin or reception can update appointments");
  }

  const existingAppointment = await prisma.appointment.findUnique({
    where: { id },
  });

  if (!existingAppointment) {
    throw new Error("Appointment not found");
  }
  // update data, if a field in request body is not provided, keep the existing value
  const doctorId = data.doctorId || existingAppointment.doctorId;
  const roomId = data.roomId || existingAppointment.roomId;
  const serviceId = data.serviceId || existingAppointment.serviceId;
  const petId = data.petId || existingAppointment.petId;

  // check if the new doctor, room, service, and pet exist
  const pet = await checkPetExists(petId);
  await checkDoctorIsActive(doctorId);
  await checkRoomExists(roomId);

  const service = await getServiceById(serviceId);
  // if startTime is provided in the request, use it, otherwise keep the existing startTime
  const parsedStartTime = data.startTime
    ? parseFutureAppointmentStartTime(data.startTime)
    : existingAppointment.startTime;
  // calculate the new endTime based on the new startTime and service duration
  const parsedEndTime = new Date(
    parsedStartTime.getTime() + service.durationMinutes * 60000
  );
  // check for conflicts with the new doctor, room, and time (exclude the current appointment from conflict check)
  const conflict = await findConflict({
    doctorId,
    roomId,
    startTime: parsedStartTime,
    endTime: parsedEndTime,
    excludeAppointmentId: id,
  });
  // if there is a conflict, find alternative slots and include them in the error response
  if (conflict) {
    const alternativeSlots = await getFreeSlots({
      doctorId,
      roomId,
      serviceId,
      date: parsedStartTime,
      limit: 3,
    });

    const error = new Error("Selected time is not available");
    error.alternativeSlots = alternativeSlots;
    throw error;
  }

  return prisma.appointment.update({
    where: { id },
    data: {
      ownerId: pet.ownerId,
      petId,
      doctorId,
      roomId,
      serviceId,
      startTime: parsedStartTime,
      endTime: parsedEndTime,
      reason: data.reason,
    },
    include: appointmentInclude,
  });
};

const updateAppointmentStatus = async (
  id,
  user,
  status,
  cancellationReason,
  roomId
) => {
  if (!allowedStatuses.includes(status)) {
    throw new Error("Invalid appointment status");
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id },
  });

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  if (!canAccessAppointment(user, appointment)) {
    throw new Error("Forbidden");
  }

  // CLIENT can only cancel appointments
  if (user.role === "CLIENT" && status !== "CANCELLED") {
    throw new Error("Clients can only cancel appointments");
  }

  // DOCTOR cannot cancel appointments
  if (user.role === "DOCTOR" && status === "CANCELLED") {
    throw new Error("Doctors are not allowed to cancel appointments");
  }

  // Cancellation reason is required when appointment is cancelled
  if (status === "CANCELLED" && !cancellationReason?.trim()) {
    throw new Error("Cancellation reason is required");
  }

  if (status === "CONFIRMED") {
    if (user.role !== "ADMIN" && user.role !== "RECEPTION") {
      throw new Error("Only admin or reception can confirm appointments");
    }
    await checkDoctorIsActive(appointment.doctorId);
    const finalRoomId = roomId || appointment.roomId;

    if (!finalRoomId) {
      throw new Error("roomId is required to confirm appointment");
    }

    await checkRoomExists(finalRoomId);

    const doctorConflict = await findConflict({
      doctorId: appointment.doctorId,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      excludeAppointmentId: id,
    });

    if (doctorConflict) {
      throw new Error("Doctor is not available for this time");
    }

    const roomConflict = await findConflict({
      roomId: finalRoomId,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      excludeAppointmentId: id,
    });

    if (roomConflict) {
      throw new Error("Selected room is not available for this time");
    }

    return prisma.appointment.update({
      where: { id },
      data: {
        status: "CONFIRMED",
        roomId: finalRoomId,
        cancellationReason: null,
      },
      include: appointmentInclude,
    });
  }

  // DOCTOR can update only own appointments, but not cancel them
  if (user.role === "DOCTOR") {
    if (appointment.doctorId !== user.doctorProfile?.id) {
      throw new Error("Doctor can update only own appointments");
    }

    if (status !== "COMPLETED") {
      throw new Error("Doctor can only complete appointments");
    }

    if (appointment.status !== "CONFIRMED") {
      throw new Error("Only confirmed appointments can be completed");
    }

    return prisma.appointment.update({
      where: { id },
      data: {
        status: "COMPLETED",
        cancellationReason: null,
      },
      include: appointmentInclude,
    });
  }

  if (status === "COMPLETED") {
    throw new Error("Only doctor can complete appointments");
  }

  if (status === "CANCELLED" && !cancellationReason?.trim()) {
    throw new Error("Cancellation reason is required");
  }

  return prisma.appointment.update({
    where: { id },
    data: {
      status,
      cancellationReason:
        status === "CANCELLED" ? cancellationReason.trim() : null,
    },
    include: appointmentInclude,
  });
};

const cancelAppointment = async (id, user, cancellationReason) => {
  if (!cancellationReason?.trim()) {
    throw new Error("Cancellation reason is required");
  }

  const appointment = await updateAppointmentStatus(
    id,
    user,
    "CANCELLED",
    cancellationReason.trim()
  );

  try {
    await notificationService.sendAppointmentCancelled(appointment.id); // send cancellation email to the client
  } catch (error) {
    console.error("Appointment cancellation email error:", error.message);
  }

  return appointment;
};

module.exports = {
  getAllAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  cancelAppointment,
  getFreeSlots,
};
