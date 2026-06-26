const fs = require("fs");
const prisma = require("../config/prisma");

const medicalRecordInclude = {
  appointment: true,

  pet: {
    include: {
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

  prescriptions: {
    include: {
      product: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  },

  attachments: {
    orderBy: {
      uploadedAt: "desc",
    },
  },
};

const canAccessPetMedicalRecords = async (user, petId) => { // check access to medical records of a pet 
  const pet = await prisma.pet.findUnique({
    where: { id: petId },
  });

  if (!pet) {
    throw new Error("Pet not found");
  }

  if (user.role === "ADMIN") {
    return true;
  }

  if (user.role === "CLIENT") {
    return user.ownerProfile?.id === pet.ownerId;
  }

  if (user.role === "DOCTOR") { // doctors can access medical records of pets they had appointments with (min 1 appointment to access all records of the pet)
    const doctorAppointment = await prisma.appointment.findFirst({
      where: {
        petId,
        doctorId: user.doctorProfile?.id,
      },
    });

    return Boolean(doctorAppointment);
  }

  return false;
};

const canAccessMedicalRecord = async (user, medicalRecord) => { // check access to a specific medical record
  if (user.role === "ADMIN") {
    return true;
  }

  if (user.role === "CLIENT") {
    return user.ownerProfile?.id === medicalRecord.pet.ownerId;
  }

  if (user.role === "DOCTOR") {
    return canAccessPetMedicalRecords(user, medicalRecord.petId);
  }

  return false;
};

const canManageMedicalRecord = (user, medicalRecord) => { // check access to create/update medical record
  if (user.role === "ADMIN") {
    return true;
  }

  if (user.role === "DOCTOR") {
    return user.doctorProfile?.id === medicalRecord.doctorId;
  }

  return false;
};

const getMedicalRecordsByPet = async (petId, user) => {  // get pet's medical records and check access to them
  const hasAccess = await canAccessPetMedicalRecords(user, petId);

  if (!hasAccess) {
    throw new Error("Forbidden");
  }

  return prisma.medicalRecord.findMany({
    where: {
      petId,
    },
    include: medicalRecordInclude,
    orderBy: {
      createdAt: "desc",
    },
  });
};

const getPetTimeline = async (petId, user) => { // get pet's timeline (appointments with medical records) and check access to it
  const hasAccess = await canAccessPetMedicalRecords(user, petId);

  if (!hasAccess) {
    throw new Error("Forbidden");
  }

  return prisma.appointment.findMany({
    where: {
      petId,
      status: {
        not: "CANCELLED",
      },
    },
    orderBy: {
      startTime: "desc",
    },
    include: {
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

      pet: true,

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

      medicalRecord: {
        include: {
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

          prescriptions: {
            include: {
              product: true,
            },
            orderBy: {
              createdAt: "desc",
            },
          },

          attachments: {
            orderBy: {
              uploadedAt: "desc",
            },
          },
        },
      },
    },
  });
};

const getMedicalRecordById = async (id, user) => { // get medical record by id and check access to it
  const medicalRecord = await prisma.medicalRecord.findUnique({
    where: { id },
    include: medicalRecordInclude,
  });

  if (!medicalRecord) {
    throw new Error("Medical record not found");
  }

  if (!(await canAccessMedicalRecord(user, medicalRecord))) {
    throw new Error("Forbidden");
  }

  return medicalRecord;
};

const createMedicalRecord = async (user, data) => { // create medical record for an appointment and check access to it
  const {
    appointmentId,
    diagnosis,
    treatment,
    recommendations,
    followUpRequired,
    followUpDate,
  } = data;

  if (!appointmentId || !diagnosis) {
    throw new Error("appointmentId and diagnosis are required");
  }

  if (user.role !== "DOCTOR" && user.role !== "ADMIN") {
    throw new Error("Only doctor or admin can create medical records");
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      medicalRecord: true,
      pet: true,
    },
  });

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  if (appointment.status === "CANCELLED") {
    throw new Error("Cannot create medical record for cancelled appointment");
  }

  if (appointment.medicalRecord) { // 1 appointment can have only 1 medical record
    throw new Error("Medical record already exists for this appointment");
  }

  if (
    user.role === "DOCTOR" &&
    appointment.doctorId !== user.doctorProfile?.id
  ) {
    throw new Error("Doctor can create medical record only for own appointment");
  }

  // record creation and appointment status update should be at once (transaction is used to ensure data consistency)
  // if there is an error during record creation or appointment update, the transaction will be rolled back and no partial data will be saved
  const createdRecord = await prisma.$transaction(async (tx) => {
    const record = await tx.medicalRecord.create({
      data: {
        appointmentId,
        petId: appointment.petId,
        doctorId: appointment.doctorId,
        diagnosis,
        treatment,
        recommendations,
        followUpRequired: Boolean(followUpRequired),
        followUpDate: followUpDate ? new Date(followUpDate) : null,
      },
    });

    await tx.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "COMPLETED",
      },
    });

    return record;
  });

  return getMedicalRecordById(createdRecord.id, user);
};

const updateMedicalRecord = async (id, user, data) => {
  const medicalRecord = await prisma.medicalRecord.findUnique({
    where: { id },
    include: {
      pet: true,
    },
  });

  if (!medicalRecord) {
    throw new Error("Medical record not found");
  }
  // only doctor who created the record or admin can update it
  if (!canManageMedicalRecord(user, medicalRecord)) {
    throw new Error("Forbidden");
  }

  const updateData = {};

  if (data.diagnosis !== undefined) updateData.diagnosis = data.diagnosis;
  if (data.treatment !== undefined) updateData.treatment = data.treatment;
  if (data.recommendations !== undefined) {
    updateData.recommendations = data.recommendations;
  }
  if (data.followUpRequired !== undefined) {
    updateData.followUpRequired = Boolean(data.followUpRequired);
  }
  if (data.followUpDate !== undefined) {
    updateData.followUpDate = data.followUpDate
      ? new Date(data.followUpDate)
      : null;
  }

  const updatedRecord = await prisma.medicalRecord.update({
    where: { id },
    data: updateData,
  });
  // return getMedicalRecordById to return the updated record with all related data (full info)
  return getMedicalRecordById(updatedRecord.id, user);
};

const addPrescription = async (medicalRecordId, user, data) => {
  const { productId, title, dosage, instructions, validUntil } = data;

  const medicalRecord = await prisma.medicalRecord.findUnique({
    where: { id: medicalRecordId },
    include: {
      pet: true,
    },
  });

  if (!medicalRecord) {
    throw new Error("Medical record not found");
  }

  if (!canManageMedicalRecord(user, medicalRecord)) {
    throw new Error("Forbidden");
  }

  let product = null;

  if (productId) {
    product = await prisma.product.findUnique({
      where: { id: productId },
    });
    // if productId is provided, the product must exist and be active (available for prescription)
    if (!product || !product.isActive) {
      throw new Error("Product not found or inactive");
    }
  }
  // prescription must have either a linked product or a custom title (for non-product prescriptions)
  if (!title && !product) {
    throw new Error("Prescription title or productId is required");
  }

  return prisma.prescription.create({
    data: {
      medicalRecordId,
      ownerId: medicalRecord.pet.ownerId,
      doctorId: medicalRecord.doctorId,
      productId: productId || null,
      title: title || product.name,
      dosage,
      instructions,
      validUntil: validUntil ? new Date(validUntil) : null,
      isActive: true,
    },
    include: {
      product: true,
    },
  });
};

const removeUploadedFiles = (files = []) => { // if there is an error during file processing, the uploaded files should be removed to prevent orphan files on the server
  files.forEach((file) => {
    if (file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
  });
};

const addAttachments = async (medicalRecordId, user, files = []) => {
  const medicalRecord = await prisma.medicalRecord.findUnique({
    where: { id: medicalRecordId },
    include: {
      pet: true,
    },
  });

  if (!medicalRecord) {
    removeUploadedFiles(files);
    throw new Error("Medical record not found");
  }
  // Admin and doctor who created the record can add attachments to it
  if (!canManageMedicalRecord(user, medicalRecord)) {
    removeUploadedFiles(files);
    throw new Error("Forbidden");
  }

  if (!files.length) {
    throw new Error("No files uploaded");
  }
  // check ihow much files are already uploaded
  const existingCount = await prisma.attachment.count({
    where: {
      medicalRecordId,
    },
  });
  //check if existing files + new files > limit of 10 files per medical record
  if (existingCount + files.length > 10) {
    removeUploadedFiles(files);
    throw new Error("Maximum 10 files are allowed per medical record");
  }

  const attachmentsData = files.map((file) => ({
    medicalRecordId,
    originalName: file.originalname,
    filePath: `/uploads/medical-records/${file.filename}`,
    mimeType: file.mimetype,
    sizeBytes: file.size,
  }));

  await prisma.attachment.createMany({
    data: attachmentsData,
  });

  return prisma.attachment.findMany({
    where: {
      medicalRecordId,
    },
    orderBy: {
      uploadedAt: "desc",
    },
  });
};

module.exports = {
  getMedicalRecordsByPet,
  getPetTimeline,
  getMedicalRecordById,
  createMedicalRecord,
  updateMedicalRecord,
  addPrescription,
  addAttachments,
  removeUploadedFiles,
};
