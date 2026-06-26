import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./PetDetailPage.css";

const emptyVaccinationForm = {
  vaccineName: "",
  dateGiven: "",
  nextDueDate: "",
  notes: "",
};

const emptyAllergyForm = {
  name: "",
  notes: "",
};

const emptyPetForm = {
  name: "",
  species: "",
  breed: "",
  gender: "UNKNOWN",
  birthDate: "",
  notes: "",
};

const PetDetailPage = () => {
  const { petId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [pet, setPet] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [timelineError, setTimelineError] = useState("");
  const [vaccinationForm, setVaccinationForm] = useState(emptyVaccinationForm);
  const [allergyForm, setAllergyForm] = useState(emptyAllergyForm);
  const [petForm, setPetForm] = useState(emptyPetForm);
  const [showPetEditModal, setShowPetEditModal] = useState(false);
  const [showVaccinationForm, setShowVaccinationForm] = useState(false);
  const [showAllergyForm, setShowAllergyForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const canAddVaccination = ["ADMIN", "RECEPTION", "DOCTOR"].includes(
    user?.role
  );
  const canAddAllergy = ["ADMIN", "RECEPTION", "DOCTOR"].includes(user?.role);
  const canEditPet = ["ADMIN", "CLIENT"].includes(user?.role);
  const canViewMedicalRecords = ["ADMIN", "DOCTOR", "CLIENT"].includes(
    user?.role
  );

  const roleBase = user?.role?.toLowerCase();

  const fetchPetDetail = async () => {
    try {
      setLoading(true);
      setError("");
      setTimelineError("");

      const petResponse = await api.get(`/pets/${petId}`);
      setPet(petResponse.data.data);

      try {
        const timelineResponse = await api.get(
          `/medical-records/pet/${petId}/timeline`
        );
        setTimeline(timelineResponse.data.data || []);
      } catch (error) {
        setTimeline([]);
        setTimelineError(
          error.response?.data?.message ||
            "Medical timeline is not available for this pet"
        );
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch pet profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPetDetail();
  }, [petId]);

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

  const formatDateTime = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleString("bg-BG", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getVaccinationStatus = (vaccination) => {
    if (!vaccination.nextDueDate) return "recorded";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(vaccination.nextDueDate);
    dueDate.setHours(0, 0, 0, 0);

    const daysUntilDue = Math.ceil(
      (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysUntilDue < 0) return "overdue";
    if (daysUntilDue <= 14) return "due-soon";
    return "scheduled";
  };

  const getLatestVaccinationsByName = (vaccinations = []) => {
    const latestByName = new Map();

    vaccinations.forEach((vaccination) => {
      const vaccineKey = (vaccination.vaccineName || "")
        .trim()
        .toLowerCase();

      if (!vaccineKey) return;

      const currentLatest = latestByName.get(vaccineKey);
      const currentDate = new Date(vaccination.dateGiven || vaccination.createdAt);
      const latestDate = currentLatest
        ? new Date(currentLatest.dateGiven || currentLatest.createdAt)
        : null;

      if (!currentLatest || currentDate > latestDate) {
        latestByName.set(vaccineKey, vaccination);
      }
    });

    return Array.from(latestByName.values());
  };

  const vaccinationAlerts = useMemo(() => {
    return getLatestVaccinationsByName(pet?.vaccinations || [])
      .filter((vaccination) =>
        ["overdue", "due-soon"].includes(getVaccinationStatus(vaccination))
      )
      .sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate));
  }, [pet?.vaccinations]);

  const upcomingAppointments = useMemo(() => {
    const now = new Date();

    return timeline
      .filter((appointment) => new Date(appointment.startTime) >= now)
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      .slice(0, 3);
  }, [timeline]);

  const handleVaccinationChange = (event) => {
    const { name, value } = event.target;

    setVaccinationForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAllergyChange = (event) => {
    const { name, value } = event.target;

    setAllergyForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePetFormChange = (event) => {
    const { name, value } = event.target;

    setPetForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const openPetEditModal = () => {
    setError("");
    setSuccessMessage("");
    setPetForm({
      name: pet.name || "",
      species: pet.species || "",
      breed: pet.breed || "",
      gender: pet.gender || "UNKNOWN",
      birthDate: formatInputDate(pet.birthDate),
      notes: pet.notes || "",
    });
    setShowPetEditModal(true);
  };

  const closePetEditModal = () => {
    setShowPetEditModal(false);
    setPetForm(emptyPetForm);
  };

  const handleUpdatePet = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await api.put(`/pets/${petId}`, {
        name: petForm.name,
        species: petForm.species,
        breed: petForm.breed,
        gender: petForm.gender,
        birthDate: petForm.birthDate || null,
        notes: petForm.notes,
      });

      setSuccessMessage("Pet updated successfully");
      closePetEditModal();
      await fetchPetDetail();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update pet");
    } finally {
      setSaving(false);
    }
  };

  const handleAddVaccination = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await api.post(`/pets/${petId}/vaccinations`, {
        vaccineName: vaccinationForm.vaccineName.trim(),
        dateGiven: vaccinationForm.dateGiven,
        nextDueDate: vaccinationForm.nextDueDate || null,
        notes: vaccinationForm.notes.trim(),
      });

      setSuccessMessage("Vaccination added successfully");
      setVaccinationForm(emptyVaccinationForm);
      setShowVaccinationForm(false);
      await fetchPetDetail();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to add vaccination");
    } finally {
      setSaving(false);
    }
  };

  const handleAddAllergy = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await api.post(`/pets/${petId}/allergies`, {
        name: allergyForm.name.trim(),
        notes: allergyForm.notes.trim(),
      });

      setSuccessMessage("Allergy added successfully");
      setAllergyForm(emptyAllergyForm);
      setShowAllergyForm(false);
      await fetchPetDetail();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to add allergy");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-card">
        <h1>Pet Profile</h1>
        <p>Loading pet profile...</p>
      </div>
    );
  }

  if (!pet) {
    return (
      <div className="page-card">
        <h1>Pet Profile</h1>
        <p>{error || "Pet profile not found."}</p>
      </div>
    );
  }

  return (
    <div className="pet-detail-page">
      <div className="page-card pet-detail-hero">
        <div className="pet-detail-title">
          <div className="pet-detail-avatar">
            {pet.name?.charAt(0)?.toUpperCase() || "P"}
          </div>

          <div>
            <h1>{pet.name}</h1>
            <p>
              {pet.species || "-"}
              {pet.breed ? ` - ${pet.breed}` : ""}
            </p>
          </div>
        </div>

        <div className="pet-detail-actions">
          <button type="button" onClick={() => navigate(`/${roleBase}/pets`)}>
            Back to Pets
          </button>

          {canEditPet && (
            <button type="button" onClick={openPetEditModal}>
              Edit
            </button>
          )}

          {roleBase && canViewMedicalRecords && (
            <button
              type="button"
              onClick={() => navigate(`/${roleBase}/medical-records?petId=${pet.id}`)}
            >
              Medical Records
            </button>
          )}
        </div>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      {showPetEditModal && (
        <div className="pet-detail-modal-overlay" onClick={closePetEditModal}>
          <div
            className="pet-detail-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pet-detail-modal-header">
              <div>
                <h2>Edit Pet</h2>
                <p>Update profile information for {pet.name}.</p>
              </div>

              <button type="button" onClick={closePetEditModal}>
                x
              </button>
            </div>

            <form className="pet-detail-edit-form" onSubmit={handleUpdatePet}>
              <label>
                Pet Name
                <input
                  name="name"
                  value={petForm.name}
                  onChange={handlePetFormChange}
                  required
                />
              </label>

              <label>
                Species
                <input
                  name="species"
                  value={petForm.species}
                  onChange={handlePetFormChange}
                  required
                />
              </label>

              <label>
                Breed
                <input
                  name="breed"
                  value={petForm.breed}
                  onChange={handlePetFormChange}
                />
              </label>

              <label>
                Gender
                <select
                  name="gender"
                  value={petForm.gender}
                  onChange={handlePetFormChange}
                >
                  <option value="UNKNOWN">Unknown</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </label>

              <label>
                Birth Date
                <input
                  type="date"
                  name="birthDate"
                  value={petForm.birthDate}
                  onChange={handlePetFormChange}
                />
              </label>

              <label className="pet-detail-edit-notes">
                Description / Notes
                <textarea
                  name="notes"
                  value={petForm.notes}
                  onChange={handlePetFormChange}
                />
              </label>

              <div className="pet-detail-edit-actions">
                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button type="button" onClick={closePetEditModal}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {vaccinationAlerts.length > 0 && (
        <div className="page-card pet-vaccine-alert-card">
          <h2>Vaccination Reminders</h2>

          <div className="pet-vaccine-alert-list">
            {vaccinationAlerts.map((vaccination) => {
              const status = getVaccinationStatus(vaccination);

              return (
                <div key={vaccination.id} className={`pet-vaccine-alert ${status}`}>
                  <strong>{vaccination.vaccineName}</strong>
                  <span>
                    {status === "overdue" ? "Overdue since" : "Due soon"}{" "}
                    {formatDate(vaccination.nextDueDate)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="page-card pet-detail-tabs-card">
        <div className="pet-detail-tabs">
          {[
            { label: "Overview", value: "overview" },
            { label: "Vaccinations", value: "vaccinations" },
            { label: "Appointments", value: "appointments" },
          ].map((tab) => (
            <button
              type="button"
              key={tab.value}
              className={activeTab === tab.value ? "active" : ""}
              onClick={() => setActiveTab(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "overview" && (
        <div className="pet-detail-grid">
          <section className="page-card pet-detail-card">
            <h2>Profile</h2>

            <div className="pet-detail-info-grid">
              <div>
                <span>Gender</span>
                <strong>{pet.gender || "-"}</strong>
              </div>

              <div>
                <span>Birth Date</span>
                <strong>{formatDate(pet.birthDate)}</strong>
              </div>

              <div>
                <span>Owner</span>
                <strong>{pet.owner?.user?.name || "-"}</strong>
              </div>

              <div>
                <span>Owner Email</span>
                <strong>{pet.owner?.user?.email || "-"}</strong>
              </div>
            </div>

            <div className="pet-detail-notes">
              <h3>Notes</h3>
              <p>{pet.notes || "No notes added."}</p>
            </div>
          </section>

          <section className="page-card pet-detail-card">
            <div className="pet-detail-section-header">
              <div>
                <h2>Allergies</h2>
                <p>Track important reactions and sensitivities.</p>
              </div>

              {canAddAllergy && (
                <button
                  type="button"
                  onClick={() => setShowAllergyForm((prev) => !prev)}
                >
                  Add
                </button>
              )}
            </div>

            {showAllergyForm && (
              <form
                className="pet-detail-form pet-detail-allergy-form"
                onSubmit={handleAddAllergy}
              >
                <input
                  type="text"
                  name="name"
                  placeholder="Allergy name"
                  value={allergyForm.name}
                  onChange={handleAllergyChange}
                  required
                />

                <textarea
                  name="notes"
                  placeholder="Notes"
                  value={allergyForm.notes}
                  onChange={handleAllergyChange}
                />

                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Allergy"}
                </button>
              </form>
            )}

            {pet.allergies?.length ? (
              <div className="pet-detail-tags">
                {pet.allergies.map((allergy) => (
                  <span key={allergy.id}>{allergy.name}</span>
                ))}
              </div>
            ) : (
              <p className="pet-detail-empty">No allergies added.</p>
            )}
          </section>
        </div>
      )}

      {activeTab === "vaccinations" && (
        <section className="page-card pet-detail-card">
          <div className="pet-detail-section-header">
            <div>
              <h2>Vaccinations</h2>
              <p>Track vaccine history and next due dates.</p>
            </div>

            {canAddVaccination && (
              <button
                type="button"
                onClick={() => setShowVaccinationForm((prev) => !prev)}
              >
                Add
              </button>
            )}
          </div>

          {showVaccinationForm && (
            <form className="pet-detail-form" onSubmit={handleAddVaccination}>
              <input
                type="text"
                name="vaccineName"
                placeholder="Vaccine name"
                value={vaccinationForm.vaccineName}
                onChange={handleVaccinationChange}
                required
              />

              <input
                type="date"
                name="dateGiven"
                value={vaccinationForm.dateGiven}
                onChange={handleVaccinationChange}
                required
              />

              <input
                type="date"
                name="nextDueDate"
                value={vaccinationForm.nextDueDate}
                onChange={handleVaccinationChange}
              />

              <textarea
                name="notes"
                placeholder="Notes"
                value={vaccinationForm.notes}
                onChange={handleVaccinationChange}
              />

              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Vaccination"}
              </button>
            </form>
          )}

          {pet.vaccinations?.length ? (
            <div className="pet-detail-vaccination-list">
              {pet.vaccinations.map((vaccination) => {
                const status = getVaccinationStatus(vaccination);

                return (
                  <div key={vaccination.id} className={`pet-detail-vaccine ${status}`}>
                    <div>
                      <strong>{vaccination.vaccineName}</strong>
                      <span>Given {formatDate(vaccination.dateGiven)}</span>
                    </div>

                    <span>Next due {formatDate(vaccination.nextDueDate)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="pet-detail-empty">No vaccinations added.</p>
          )}
        </section>
      )}

      {activeTab === "appointments" && (
        <section className="page-card pet-detail-card">
          <h2>Upcoming Appointments</h2>

          {upcomingAppointments.length ? (
            <div className="pet-detail-appointments">
              {upcomingAppointments.map((appointment) => (
                <div key={appointment.id} className="pet-detail-appointment">
                  <strong>{formatDateTime(appointment.startTime)}</strong>
                  <span>{appointment.service?.name || "Service not set"}</span>
                  <span>{appointment.doctor?.user?.name || "Doctor not set"}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="pet-detail-empty">
              {timelineError || "No upcoming appointments."}
            </p>
          )}
        </section>
      )}

    </div>
  );
};

export default PetDetailPage;
