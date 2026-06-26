const prisma = require("../config/prisma");

const petInclude = {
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
  vaccinations: {
    orderBy: {
      dateGiven: "desc",
    },
  },
  allergies: {
    orderBy: {
      createdAt: "desc",
    },
  },
};

const getOwnerIdForCurrentUser = (user) => { // Helper function to get the ownerId for the current user (if they are a client)
  if (!user.ownerProfile) {
    throw new Error("Owner profile not found for current user");
  }

  return user.ownerProfile.id;
};

const canClientAccessPet = (user, pet) => { // Helper function to check if a client user can access a specific pet (only if they own it)
  return user.role === "CLIENT" && user.ownerProfile?.id === pet.ownerId;
};

const canManagePet = (user, pet) => { // Helper function to check if a user can manage (update/delete) a specific pet (admin, reception, or the owning client)
  if (user.role === "ADMIN" || user.role === "RECEPTION") {
    return true;
  }

  if (canClientAccessPet(user, pet)) {
    return true;
  }

  return false;
};

const getAllPets = async (user) => { // Get all pets, with access control based on user role
  if (user.role === "CLIENT") {
    const ownerId = getOwnerIdForCurrentUser(user);

    return prisma.pet.findMany({
      where: {
        ownerId,
      },
      include: petInclude,
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  if (["ADMIN", "RECEPTION", "DOCTOR"].includes(user.role)) {
    return prisma.pet.findMany({
      include: petInclude,
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  throw new Error("Forbidden");
};

const getPetById = async (id, user) => { // Get a single pet by ID, with access control based on user role
  const pet = await prisma.pet.findUnique({
    where: { id },
    include: petInclude,
  });

  if (!pet) {
    throw new Error("Pet not found");
  }

  if (user.role === "CLIENT" && !canClientAccessPet(user, pet)) {
    throw new Error("Forbidden");
  }

  return pet;
};

const createPet = async (user, data) => { // Create a new pet, with access control based on user role and ownership
  const {
    ownerId,
    name,
    species,
    breed,
    gender,
    birthDate,
    notes,
  } = data;

  if (!name || !species) {
    throw new Error("Name and species are required");
  }

  let finalOwnerId = ownerId;

  if (user.role === "CLIENT") {
    finalOwnerId = getOwnerIdForCurrentUser(user);
  }

  if (user.role === "DOCTOR") {
    throw new Error("Doctors cannot create pets");
  }

  if ((user.role === "ADMIN" || user.role === "RECEPTION") && !finalOwnerId) {
    throw new Error("ownerId is required");
  }

  const owner = await prisma.ownerProfile.findUnique({
    where: {
      id: finalOwnerId,
    },
  });

  if (!owner) {
    throw new Error("Owner not found");
  }

  return prisma.pet.create({
    data: {
      ownerId: finalOwnerId,
      name,
      species,
      breed,
      gender: gender || "UNKNOWN",
      birthDate: birthDate ? new Date(birthDate) : null,
      notes,
    },
    include: petInclude,
  });
};

const updatePet = async (id, user, data) => { // Update an existing pet, with access control based on user role and ownership
  const pet = await prisma.pet.findUnique({
    where: { id },
  });

  if (!pet) {
    throw new Error("Pet not found");
  }

  if (!canManagePet(user, pet)) {
    throw new Error("Forbidden");
  }

  const {
    name,
    species,
    breed,
    gender,
    birthDate,
    notes,
  } = data;

  return prisma.pet.update({
    where: { id },
    data: {
      name,
      species,
      breed,
      gender,
      birthDate: birthDate ? new Date(birthDate) : undefined,
      notes,
    },
    include: petInclude,
  });
};

const deletePet = async (id, user) => { // Delete a pet, with access control based on user role
  const pet = await prisma.pet.findUnique({
    where: { id },
  });

  if (!pet) {
    throw new Error("Pet not found");
  }

  if (user.role !== "ADMIN" && user.role !== "RECEPTION") {
    throw new Error("Only admin or reception can delete pets");
  }

  await prisma.pet.delete({
    where: { id },
  });

  return {
    message: "Pet deleted successfully",
  };
};

const addVaccination = async (petId, user, data) => {
  const pet = await prisma.pet.findUnique({
    where: { id: petId },
  });

  if (!pet) {
    throw new Error("Pet not found");
  }

  if (!["ADMIN", "RECEPTION", "DOCTOR"].includes(user.role)) {
    throw new Error("Only staff can add vaccinations");
  }

  const { vaccineName, dateGiven, nextDueDate, notes } = data;

  if (!vaccineName || !dateGiven) {
    throw new Error("Vaccine name and date given are required");
  }

  return prisma.vaccination.create({
    data: {
      petId,
      vaccineName,
      dateGiven: new Date(dateGiven),
      nextDueDate: nextDueDate ? new Date(nextDueDate) : null,
      notes,
    },
  });
};

const addAllergy = async (petId, user, data) => {
  const pet = await prisma.pet.findUnique({
    where: { id: petId },
  });

  if (!pet) {
    throw new Error("Pet not found");
  }

  if (!["ADMIN", "RECEPTION", "DOCTOR"].includes(user.role)) {
    throw new Error("Only staff can add allergies");
  }

  const { name, notes } = data;

  if (!name) {
    throw new Error("Allergy name is required");
  }

  return prisma.allergy.create({
    data: {
      petId,
      name,
      notes,
    },
  });
};

module.exports = {
  getAllPets,
  getPetById,
  createPet,
  updatePet,
  deletePet,
  addVaccination,
  addAllergy,
};