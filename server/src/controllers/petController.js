const petService = require("../services/petService");

const getAllPets = async (req, res) => {
  try {
    const pets = await petService.getAllPets(req.user);

    return res.status(200).json({
      message: "Pets fetched successfully",
      data: pets,
    });
  } catch (error) {
    return res.status(403).json({
      message: error.message,
    });
  }
};

const getPetById = async (req, res) => {
  try {
    const { id } = req.params;

    const pet = await petService.getPetById(id, req.user);

    return res.status(200).json({
      message: "Pet fetched successfully",
      data: pet,
    });
  } catch (error) {
    return res.status(404).json({
      message: error.message,
    });
  }
};

const createPet = async (req, res) => {
  try {
    const pet = await petService.createPet(req.user, req.body);

    return res.status(201).json({
      message: "Pet created successfully",
      data: pet,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const updatePet = async (req, res) => {
  try {
    const { id } = req.params;

    const pet = await petService.updatePet(id, req.user, req.body);

    return res.status(200).json({
      message: "Pet updated successfully",
      data: pet,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const deletePet = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await petService.deletePet(id, req.user);

    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const addVaccination = async (req, res) => {
  try {
    const { id } = req.params;

    const vaccination = await petService.addVaccination(id, req.user, req.body);

    return res.status(201).json({
      message: "Vaccination added successfully",
      data: vaccination,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

const addAllergy = async (req, res) => {
  try {
    const { id } = req.params;

    const allergy = await petService.addAllergy(id, req.user, req.body);

    return res.status(201).json({
      message: "Allergy added successfully",
      data: allergy,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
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