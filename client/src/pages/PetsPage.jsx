import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./PetsPage.css";

const initialFormData = {
  ownerId: "",
  name: "",
  species: "",
  breed: "",
  gender: "UNKNOWN",
  birthDate: "",
  notes: "",
};

const PetsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [pets, setPets] = useState([]);
  const [owners, setOwners] = useState([]);
  const [selectedPetId, setSelectedPetId] = useState(null);
  const [collapsedLetters, setCollapsedLetters] = useState([]);

  const [formData, setFormData] = useState(initialFormData);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPetId, setEditingPetId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [showAllergyForm, setShowAllergyForm] = useState(false);
  const [showVaccinationForm, setShowVaccinationForm] = useState(false);

  const [allergyForm, setAllergyForm] = useState({
    name: "",
  });

  const [vaccinationForm, setVaccinationForm] = useState({
    name: "",
    dateGiven: "",
    nextDueDate: "",
  });

  const canCreatePet = ["ADMIN", "RECEPTION", "CLIENT"].includes(user?.role);
  const createPetButtonText =
    user?.role === "CLIENT" ? "Add Pet" : "Create Pet Profile";
  const canEditPet = ["ADMIN", "RECEPTION", "CLIENT"].includes(user?.role);
  const canManageCareInfo = ["ADMIN", "RECEPTION", "DOCTOR"].includes(user?.role);

  const canViewMedicalHistory = ["ADMIN", "DOCTOR", "CLIENT"].includes(
    user?.role
  );

  const needsOwnerSelect = ["ADMIN", "RECEPTION"].includes(user?.role);

  const selectedPet = pets.find((pet) => pet.id === selectedPetId);

  const shouldUseAlphabetGroups = ["ADMIN", "DOCTOR", "RECEPTION"].includes(
    user?.role
  );

  const sortedPets = [...pets].sort((a, b) =>
    (a.name || "").localeCompare(b.name || "", "en", {
      sensitivity: "base",
    })
  );

  const groupedPets = sortedPets.reduce((groups, pet) => {
    const firstLetter = (pet.name?.charAt(0) || "#").toUpperCase();

    if (!groups[firstLetter]) {
      groups[firstLetter] = [];
    }

    groups[firstLetter].push(pet);

    return groups;
  }, {});

  const fetchPets = async () => {
    const response = await api.get("/pets");
    const petsData = response.data.data;

    setPets(petsData);

    if (selectedPetId) {
      setSelectedPetId(null);
    }
  };

  const fetchOwners = async () => {
    if (!needsOwnerSelect) {
      return;
    }

    const response = await api.get("/owners");
    setOwners(response.data.data);
  };

  const fetchPageData = async () => {
    try {
      setLoading(true);
      setError("");

      await fetchPets();
      await fetchOwners();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch pets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPageData();
  }, [user?.role]);

  const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("bg-BG", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  const formatInputDate = (value) => {
    if (!value) return "";

    return new Date(value).toISOString().split("T")[0];
  };

  const getOwnerName = (pet) => {
    return pet.owner?.user?.name || "Unknown owner";
  };

  const getOwnerEmail = (pet) => {
    return pet.owner?.user?.email || "-";
  };

  const toggleLetterGroup = (letter, groupPets) => {
    const isCurrentlyCollapsed = collapsedLetters.includes(letter);

    if (
      !isCurrentlyCollapsed &&
      groupPets.some((pet) => pet.id === selectedPetId)
    ) {
      setSelectedPetId(null);
    }

    setCollapsedLetters((prev) =>
      prev.includes(letter)
        ? prev.filter((item) => item !== letter)
        : [...prev, letter]
    );
  };

  const getPetDescription = (pet) => {
    return pet.notes || pet.description || "No description added.";
  };

  const getAllergyName = (allergy) => {
    return allergy.name || allergy.allergen || allergy.title || "Allergy";
  };

  const getVaccinationName = (vaccination) => {
    return (
      vaccination.name ||
      vaccination.vaccineName ||
      vaccination.title ||
      "Vaccination"
    );
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setEditingPetId(null);
    setShowCreateForm(false);
  };

  const handleOpenCreateForm = () => {
    setError("");
    setSuccessMessage("");
    setEditingPetId(null);
    setFormData(initialFormData);
    setShowCreateForm((prev) => !prev);
  };

  const handleEditPet = (pet) => {
    setError("");
    setSuccessMessage("");
    setShowCreateForm(true);
    setEditingPetId(pet.id);

    setFormData({
      ownerId: pet.ownerId || pet.owner?.id || "",
      name: pet.name || "",
      species: pet.species || "",
      breed: pet.breed || "",
      gender: pet.gender || "UNKNOWN",
      birthDate: formatInputDate(pet.birthDate),
      notes: pet.notes || pet.description || "",
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");
    setSaving(true);

    try {
      const payload = {
        name: formData.name,
        species: formData.species,
        breed: formData.breed,
        gender: formData.gender,
        birthDate: formData.birthDate || null,
        notes: formData.notes,
      };

      if (needsOwnerSelect) {
        payload.ownerId = formData.ownerId;
      }

      if (editingPetId) {
        await api.put(`/pets/${editingPetId}`, payload);
        setSuccessMessage("Pet updated successfully");
      } else {
        const response = await api.post("/pets", payload);
        setSuccessMessage("Pet created successfully");

        const createdPet = response.data.data;
        if (createdPet?.id) {
          handleOpenPetProfile(createdPet.id);
        }
      }

      resetForm();
      await fetchPets();
    } catch (error) {
      setError(
        error.response?.data?.message ||
        (editingPetId ? "Failed to update pet" : "Failed to create pet")
      );
    } finally {
      setSaving(false);
    }
  };
  const handleAddAllergy = async (event) => {
    event.preventDefault();

    if (!selectedPet?.id) return;

    try {
      setError("");
      setSuccessMessage("");

      await api.post(`/pets/${selectedPet.id}/allergies`, allergyForm);

      setSuccessMessage("Allergy added successfully");
      setAllergyForm({ name: "" });
      setShowAllergyForm(false);

      await fetchPets();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to add allergy");
    }
  };

  const handleAddVaccination = async (event) => {
    event.preventDefault();

    if (!selectedPet?.id) return;

    if (!vaccinationForm.name.trim() || !vaccinationForm.dateGiven) {
      setError("Vaccine name and date given are required");
      return;
    }

    try {
      setError("");
      setSuccessMessage("");

      await api.post(`/pets/${selectedPet.id}/vaccinations`, {
        vaccineName: vaccinationForm.name.trim(),
        dateGiven: vaccinationForm.dateGiven,
        nextDueDate: vaccinationForm.nextDueDate || null,
      });

      setSuccessMessage("Vaccination added successfully");

      setVaccinationForm({
        name: "",
        dateGiven: "",
        nextDueDate: "",
      });

      setShowVaccinationForm(false);

      await fetchPets();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to add vaccination");
    }
  };

  const handleOpenMedicalHistory = (petId) => {
    const roleBase = user?.role?.toLowerCase();

    if (!roleBase) return;

    navigate(`/${roleBase}/medical-records?petId=${petId}`);
  };

  const handleOpenPetProfile = (petId) => {
    const roleBase = user?.role?.toLowerCase();

    if (!roleBase) return;

    navigate(`/${roleBase}/pets/${petId}`);
  };

  const handlePetCardKeyDown = (event, petId) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpenPetProfile(petId);
    }
  };

  if (loading) {
    return (
      <div className="page-card">
        <h1>Pets</h1>
        <p>Loading pets...</p>
      </div>
    );
  }

  return (
    <div className="pets-page">
      <div className="page-card pets-top-card">
        <div>
          <h1>Pets / Patient Cards</h1>
          <p>
            View and manage animal profiles, basic patient information,
            vaccinations and allergies.
          </p>
        </div>

        {canCreatePet && (
          <button
            type="button"
            className="create-pet-toggle"
            onClick={handleOpenCreateForm}
          >
            {showCreateForm ? "Close Form" : createPetButtonText}
          </button>
        )}
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      {canCreatePet && showCreateForm && (
        <div className="pet-modal-overlay" onClick={resetForm}>
          <div className="pet-modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="pet-modal-header">
              <h2>{editingPetId ? "Edit Pet" : createPetButtonText}</h2>

              <button
                type="button"
                className="pet-modal-close"
                onClick={resetForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="pet-form">
              {needsOwnerSelect && (
                <div className="form-group">
                  <label>Owner</label>
                  <select
                    name="ownerId"
                    value={formData.ownerId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select owner</option>

                    {owners.map((owner) => (
                      <option key={owner.id} value={owner.id}>
                        {owner.user.name} — {owner.user.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-group">
                <label>Pet Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Species</label>
                <input
                  type="text"
                  name="species"
                  value={formData.species}
                  onChange={handleChange}
                  placeholder="Dog, Cat, Rabbit..."
                  required
                />
              </div>

              <div className="form-group">
                <label>Breed</label>
                <input
                  type="text"
                  name="breed"
                  value={formData.breed}
                  onChange={handleChange}
                  placeholder="Labrador, Persian..."
                />
              </div>

              <div className="form-group">
                <label>Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="UNKNOWN">Unknown</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>

              <div className="form-group">
                <label>Birth Date</label>
                <input
                  type="date"
                  name="birthDate"
                  value={formData.birthDate}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>Description / Notes</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Additional notes about the animal"
                />
              </div>

              <div className="pet-form-actions">
                <button type="submit" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingPetId
                      ? "Save Changes"
                      : createPetButtonText}
                </button>

                <button type="button" className="secondary-button" onClick={resetForm}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {pets.length === 0 ? (
        <div className="page-card pet-empty-details">
          <h2>No pets found</h2>
          <p>Create a pet profile to see patient details here.</p>
        </div>
      ) : (
        <>
          {shouldUseAlphabetGroups ? (
            <div className="alphabet-pets-list">
              {Object.entries(groupedPets).map(([letter, groupPets]) => {
                const selectedPetInThisGroup = groupPets.some(
                  (pet) => pet.id === selectedPetId
                );

                const isGroupCollapsed = collapsedLetters.includes(letter);

                return (
                  <div key={letter} className="alphabet-pet-group">
                    <button
                      type="button"
                      className="alphabet-group-header"
                      onClick={() => toggleLetterGroup(letter, groupPets)}
                    >
                      <span>{letter}</span>

                      <span
                        className={`alphabet-arrow ${isGroupCollapsed ? "collapsed" : ""
                          }`}
                      >
                        ▼
                      </span>
                    </button>

                    {
                      !isGroupCollapsed && (
                        <>
                          <div className="pets-strip">
                            {groupPets.map((pet) => (
                              <article
                                key={pet.id}
                                className="pet-strip-card"
                                role="button"
                                tabIndex={0}
                                onClick={() => handleOpenPetProfile(pet.id)}
                                onKeyDown={(event) =>
                                  handlePetCardKeyDown(event, pet.id)
                                }
                              >
                                <div className="pet-avatar">
                                  {pet.name?.charAt(0)?.toUpperCase() || "P"}
                                </div>

                                <div>
                                  <h3>{pet.name}</h3>
                                  <p>
                                    {pet.species || "-"}
                                    {pet.breed ? ` • ${pet.breed}` : " • unknown"}
                                  </p>

                                  <small>Gender: {pet.gender || "-"}</small>
                                  <small>Birth: {formatDate(pet.birthDate)}</small>

                                  {user?.role !== "CLIENT" && (
                                    <small>Owner: {getOwnerName(pet)}</small>
                                  )}
                                </div>

                                {canEditPet && (
                                  <button
                                    type="button"
                                    className="pet-card-edit-button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      handleEditPet(pet);
                                    }}
                                  >
                                    Edit
                                  </button>
                                )}
                              </article>
                            ))}
                          </div>

                          {selectedPet && selectedPetInThisGroup && (
                            <div className="pet-slide-down">
                              <div className="pet-details-panel">
                                <div className="pet-details-left">
                                  <div className="pet-profile-box">
                                    <div className="pet-avatar-large">
                                      {selectedPet.name?.charAt(0)?.toUpperCase() || "P"}
                                    </div>

                                    <div>
                                      <h2>{selectedPet.name}</h2>
                                      <p>
                                        {selectedPet.species || "-"}
                                        {selectedPet.breed
                                          ? ` • ${selectedPet.breed}`
                                          : " • unknown"}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="pet-info-table">
                                    <div>
                                      <span>Species</span>
                                      <strong>{selectedPet.species || "-"}</strong>
                                    </div>

                                    <div>
                                      <span>Breed</span>
                                      <strong>{selectedPet.breed || "unknown"}</strong>
                                    </div>

                                    <div>
                                      <span>Gender</span>
                                      <strong>{selectedPet.gender || "-"}</strong>
                                    </div>

                                    <div>
                                      <span>Birth Date</span>
                                      <strong>{formatDate(selectedPet.birthDate)}</strong>
                                    </div>

                                    {user?.role !== "CLIENT" && (
                                      <>
                                        <div>
                                          <span>Owner</span>
                                          <strong>{getOwnerName(selectedPet)}</strong>
                                        </div>

                                        <div>
                                          <span>Email</span>
                                          <strong>{getOwnerEmail(selectedPet)}</strong>
                                        </div>
                                      </>
                                    )}
                                  </div>

                                  <div className="pet-description-box">
                                    <h3>Description</h3>
                                    <p>{getPetDescription(selectedPet)}</p>
                                  </div>

                                  {editingPetId === selectedPet.id && (
                                    <div className="pet-inline-edit-card">
                                      <h3>Edit Pet Information</h3>

                                      <form onSubmit={handleSubmit} className="pet-form">
                                        {needsOwnerSelect && (
                                          <div className="form-group">
                                            <label>Owner</label>
                                            <select
                                              name="ownerId"
                                              value={formData.ownerId}
                                              onChange={handleChange}
                                              required
                                            >
                                              <option value="">Select owner</option>

                                              {owners.map((owner) => (
                                                <option key={owner.id} value={owner.id}>
                                                  {owner.user.name} — {owner.user.email}
                                                </option>
                                              ))}
                                            </select>
                                          </div>
                                        )}

                                        <div className="form-group">
                                          <label>Pet Name</label>
                                          <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                          />
                                        </div>

                                        <div className="form-group">
                                          <label>Species</label>
                                          <input
                                            type="text"
                                            name="species"
                                            value={formData.species}
                                            onChange={handleChange}
                                            required
                                          />
                                        </div>

                                        <div className="form-group">
                                          <label>Breed</label>
                                          <input
                                            type="text"
                                            name="breed"
                                            value={formData.breed}
                                            onChange={handleChange}
                                          />
                                        </div>

                                        <div className="form-group">
                                          <label>Gender</label>
                                          <select
                                            name="gender"
                                            value={formData.gender}
                                            onChange={handleChange}
                                          >
                                            <option value="UNKNOWN">Unknown</option>
                                            <option value="MALE">Male</option>
                                            <option value="FEMALE">Female</option>
                                          </select>
                                        </div>

                                        <div className="form-group">
                                          <label>Birth Date</label>
                                          <input
                                            type="date"
                                            name="birthDate"
                                            value={formData.birthDate}
                                            onChange={handleChange}
                                          />
                                        </div>

                                        <div className="form-group">
                                          <label>Description / Notes</label>
                                          <textarea
                                            name="notes"
                                            value={formData.notes}
                                            onChange={handleChange}
                                          />
                                        </div>

                                        <div className="pet-form-actions">
                                          <button type="submit" disabled={saving}>
                                            {saving ? "Saving..." : "Save Changes"}
                                          </button>

                                          <button
                                            type="button"
                                            className="secondary-button"
                                            onClick={resetForm}
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      </form>
                                    </div>
                                  )}
                                </div>

                                <div className="pet-details-middle">
                                  <div className="pet-section">
                                    <div className="pet-section-header">
                                      <h3>Allergies</h3>

                                      {canManageCareInfo && (
                                        <button
                                          type="button"
                                          onClick={() => setShowAllergyForm((prev) => !prev)}
                                        >
                                          Add Allergy
                                        </button>
                                      )}
                                    </div>

                                    {selectedPet.allergies?.length ? (
                                      <div className="pet-tags">
                                        {selectedPet.allergies.map((allergy) => (
                                          <span key={allergy.id} className="pet-allergy-tag">
                                            {getAllergyName(allergy)}
                                          </span>
                                        ))}
                                      </div>
                                    ) : (
                                      <p>No allergies added.</p>
                                    )}
                                    {showAllergyForm && selectedPet?.id === selectedPetId && (
                                      <form className="care-inline-form" onSubmit={handleAddAllergy}>
                                        <input
                                          type="text"
                                          placeholder="Allergy name"
                                          value={allergyForm.name}
                                          onChange={(event) =>
                                            setAllergyForm({ name: event.target.value })
                                          }
                                          required
                                        />

                                        <button type="submit">Save Allergy</button>
                                      </form>
                                    )}
                                  </div>

                                  <div className="pet-section">
                                    <div className="pet-section-header">
                                      <h3>Vaccinations</h3>

                                      {canManageCareInfo && (
                                        <button
                                          type="button"
                                          onClick={() => setShowVaccinationForm((prev) => !prev)}
                                        >
                                          Add Vaccination
                                        </button>
                                      )}
                                    </div>

                                    {selectedPet.vaccinations?.length ? (
                                      <div className="pet-vaccination-cards">
                                        {selectedPet.vaccinations.map((vaccination) => (
                                          <div
                                            key={vaccination.id}
                                            className="pet-vaccination-card"
                                          >
                                            <strong>{getVaccinationName(vaccination)}</strong>

                                            <span>
                                              Next due: {formatDate(vaccination.nextDueDate)}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p>No vaccinations added.</p>
                                    )}
                                    {showVaccinationForm && selectedPet?.id === selectedPetId && (
                                      <form className="care-inline-form" onSubmit={handleAddVaccination}>
                                        <div className="care-form-field">
                                          <label>Vaccination Name</label>
                                          <input
                                            name="name"
                                            type="text"
                                            placeholder="Vaccination name"
                                            value={vaccinationForm.name}
                                            onChange={(event) =>
                                              setVaccinationForm((prev) => ({
                                                ...prev,
                                                name: event.target.value,
                                              }))
                                            }
                                            required
                                          />
                                        </div>

                                        <div className="care-form-field">
                                          <label>Vaccination Date</label>
                                          <input
                                            type="date"
                                            name="dateGiven"
                                            value={vaccinationForm.dateGiven}
                                            onChange={(event) =>
                                              setVaccinationForm((prev) => ({
                                                ...prev,
                                                dateGiven: event.target.value,
                                              }))
                                            }
                                            required
                                          />
                                        </div>

                                        <div className="care-form-field">
                                          <label>Next Due Date</label>
                                          <input
                                            type="date"
                                            name="nextDueDate"
                                            value={vaccinationForm.nextDueDate}
                                            onChange={(event) =>
                                              setVaccinationForm((prev) => ({
                                                ...prev,
                                                nextDueDate: event.target.value,
                                              }))
                                            }
                                          />
                                        </div>

                                        <button type="submit">Save Vaccination</button>
                                      </form>
                                    )}
                                  </div>
                                </div>

                                <div className="pet-details-actions">
                                  {canEditPet && (
                                    <button
                                      type="button"
                                      onClick={() => handleEditPet(selectedPet)}
                                    >
                                      Edit
                                    </button>
                                  )}

                                  {canViewMedicalHistory && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenMedicalHistory(selectedPet.id)}
                                    >
                                      View Medical History
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleOpenPetProfile(selectedPet.id)}
                                  >
                                    Open Profile
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      )
                    }
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              <div className="pets-strip">
                {sortedPets.map((pet) => (
                  <article
                    key={pet.id}
                    className="pet-strip-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenPetProfile(pet.id)}
                    onKeyDown={(event) => handlePetCardKeyDown(event, pet.id)}
                  >
                    <div className="pet-avatar">
                      {pet.name?.charAt(0)?.toUpperCase() || "P"}
                    </div>

                    <div>
                      <h3>{pet.name}</h3>
                      <p>
                        {pet.species || "-"}
                        {pet.breed ? ` • ${pet.breed}` : " • unknown"}
                      </p>

                      <small>Gender: {pet.gender || "-"}</small>
                      <small>Birth: {formatDate(pet.birthDate)}</small>
                    </div>

                    {canEditPet && (
                      <button
                        type="button"
                        className="pet-card-edit-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleEditPet(pet);
                        }}
                      >
                        Edit
                      </button>
                    )}
                  </article>
                ))}
              </div>

              {selectedPet && (
                <div className="pet-slide-down">
                  <div className="pet-details-panel">
                    <div className="pet-details-left">
                      <div className="pet-profile-box">
                        <div className="pet-avatar-large">
                          {selectedPet.name?.charAt(0)?.toUpperCase() || "P"}
                        </div>

                        <div>
                          <h2>{selectedPet.name}</h2>
                          <p>
                            {selectedPet.species || "-"}
                            {selectedPet.breed
                              ? ` • ${selectedPet.breed}`
                              : " • unknown"}
                          </p>
                        </div>
                      </div>

                      <div className="pet-info-table">
                        <div>
                          <span>Species</span>
                          <strong>{selectedPet.species || "-"}</strong>
                        </div>

                        <div>
                          <span>Breed</span>
                          <strong>{selectedPet.breed || "unknown"}</strong>
                        </div>

                        <div>
                          <span>Gender</span>
                          <strong>{selectedPet.gender || "-"}</strong>
                        </div>

                        <div>
                          <span>Birth Date</span>
                          <strong>{formatDate(selectedPet.birthDate)}</strong>
                        </div>
                      </div>

                      <div className="pet-description-box">
                        <h3>Description</h3>
                        <p>{getPetDescription(selectedPet)}</p>
                      </div>

                      {editingPetId === selectedPet.id && (
                        <div className="pet-inline-edit-card">
                          <h3>Edit Pet Information</h3>

                          <form onSubmit={handleSubmit} className="pet-form">
                            <div className="form-group">
                              <label>Pet Name</label>
                              <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                              />
                            </div>

                            <div className="form-group">
                              <label>Species</label>
                              <input
                                type="text"
                                name="species"
                                value={formData.species}
                                onChange={handleChange}
                                required
                              />
                            </div>

                            <div className="form-group">
                              <label>Breed</label>
                              <input
                                type="text"
                                name="breed"
                                value={formData.breed}
                                onChange={handleChange}
                              />
                            </div>

                            <div className="form-group">
                              <label>Gender</label>
                              <select
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                              >
                                <option value="UNKNOWN">Unknown</option>
                                <option value="MALE">Male</option>
                                <option value="FEMALE">Female</option>
                              </select>
                            </div>

                            <div className="form-group">
                              <label>Birth Date</label>
                              <input
                                type="date"
                                name="birthDate"
                                value={formData.birthDate}
                                onChange={handleChange}
                              />
                            </div>

                            <div className="form-group">
                              <label>Description / Notes</label>
                              <textarea
                                name="notes"
                                value={formData.notes}
                                onChange={handleChange}
                              />
                            </div>

                            <div className="pet-form-actions">
                              <button type="submit" disabled={saving}>
                                {saving ? "Saving..." : "Save Changes"}
                              </button>

                              <button
                                type="button"
                                className="secondary-button"
                                onClick={resetForm}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>

                    <div className="pet-details-middle">
                      <div className="pet-section">
                        <h3>Allergies</h3>

                        {selectedPet.allergies?.length ? (
                          <div className="pet-tags">
                            {selectedPet.allergies.map((allergy) => (
                              <span key={allergy.id} className="pet-allergy-tag">
                                {getAllergyName(allergy)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p>No allergies added.</p>
                        )}
                      </div>

                      <div className="pet-section">
                        <h3>Vaccinations</h3>

                        {selectedPet.vaccinations?.length ? (
                          <div className="pet-vaccination-cards">
                            {selectedPet.vaccinations.map((vaccination) => (
                              <div
                                key={vaccination.id}
                                className="pet-vaccination-card"
                              >
                                <strong>{getVaccinationName(vaccination)}</strong>

                                <span>
                                  Next due: {formatDate(vaccination.nextDueDate)}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p>No vaccinations added.</p>
                        )}
                      </div>
                    </div>

                    <div className="pet-details-actions">
                      {canEditPet && (
                        <button type="button" onClick={() => handleEditPet(selectedPet)}>
                          Edit
                        </button>
                      )}

                      {canViewMedicalHistory && (
                        <button
                          type="button"
                          onClick={() => handleOpenMedicalHistory(selectedPet.id)}
                        >
                          View Medical History
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenPetProfile(selectedPet.id)}
                      >
                        Open Profile
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

        </>
      )}
    </div>
  );
};

export default PetsPage;
