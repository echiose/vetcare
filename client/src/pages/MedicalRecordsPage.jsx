import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./MedicalRecordsPage.css";

const emptyRecordForm = {
  diagnosis: "",
  treatment: "",
  recommendations: "",
  followUpRequired: false,
  followUpDate: "",
};

const emptyPrescriptionForm = {
  productId: "",
  title: "",
  dosage: "",
  instructions: "",
  validUntil: "",
};

const MedicalRecordsPage = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [pets, setPets] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [inventoryProducts, setInventoryProducts] = useState([]);

  const [selectedPetId, setSelectedPetId] = useState("");
  const [petSearchQuery, setPetSearchQuery] = useState("");

  const [createRecordForms, setCreateRecordForms] = useState({});
  const [editRecordForms, setEditRecordForms] = useState({});
  const [prescriptionForms, setPrescriptionForms] = useState({});
  const [prescriptionProductSearch, setPrescriptionProductSearch] = useState({});
  const [openProductSearchFor, setOpenProductSearchFor] = useState("");
  const [attachmentFiles, setAttachmentFiles] = useState({});

  const [openCreateRecordFor, setOpenCreateRecordFor] = useState("");
  const [openEditRecordFor, setOpenEditRecordFor] = useState("");
  const [openPrescriptionFor, setOpenPrescriptionFor] = useState("");
  const [openUploadFor, setOpenUploadFor] = useState("");

  const [loading, setLoading] = useState(true);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const [submittingRecordId, setSubmittingRecordId] = useState("");
  const [updatingRecordId, setUpdatingRecordId] = useState("");
  const [submittingPrescriptionId, setSubmittingPrescriptionId] = useState("");
  const [uploadingAttachmentId, setUploadingAttachmentId] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const canCreateMedicalRecord = ["ADMIN", "DOCTOR"].includes(user?.role);

  const fetchPets = async () => {
    const response = await api.get("/pets");
    setPets(response.data.data);
  };

  const fetchAppointments = async () => {
    const response = await api.get("/appointments");
    setAppointments(response.data.data);
  };

  const fetchInventoryProducts = async () => {
    const response = await api.get("/inventory/products?status=ACTIVE");
    setInventoryProducts(response.data.data || []);
  };

  const fetchPageData = async () => {
    try {
      setLoading(true);
      setError("");

      await fetchPets();

      if (user?.role === "DOCTOR") {
        await fetchAppointments();
      }

      if (["ADMIN", "DOCTOR"].includes(user?.role)) {
        await fetchInventoryProducts();
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch page data");
    } finally {
      setLoading(false);
    }
  };

  const fetchPetTimeline = async (petId) => {
    if (!petId) {
      setTimeline([]);
      return;
    }

    try {
      setTimelineLoading(true);
      setError("");

      const response = await api.get(`/medical-records/pet/${petId}/timeline`);

      setTimeline(response.data.data);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch pet timeline");
      setTimeline([]);
    } finally {
      setTimelineLoading(false);
    }
  };

  useEffect(() => {
    fetchPageData();
  }, [user?.role]);

  const getDoctorAccessiblePets = () => {
    const petsMap = new Map();

    appointments.forEach((appointment) => {
      if (appointment.pet) {
        petsMap.set(appointment.pet.id, {
          ...appointment.pet,
          owner: appointment.owner,
        });
      }
    });

    return Array.from(petsMap.values());
  };

  const petOptions = user?.role === "DOCTOR" ? getDoctorAccessiblePets() : pets;

  useEffect(() => {
    const petIdFromUrl = searchParams.get("petId");

    if (!petIdFromUrl) return;
    if (selectedPetId) return;
    if (petOptions.length === 0) return;

    const petExists = petOptions.some((pet) => pet.id === petIdFromUrl);

    if (petExists) {
      setSelectedPetId(petIdFromUrl);
      fetchPetTimeline(petIdFromUrl);
    }
  }, [searchParams, selectedPetId, petOptions.length]);

  const handleSelectPet = async (petId) => {
    setSelectedPetId(petId);
    setOpenCreateRecordFor("");
    setOpenEditRecordFor("");
    setOpenPrescriptionFor("");
    setOpenUploadFor("");

    await fetchPetTimeline(petId);
  };

  const handlePetChange = async (event) => {
    await handleSelectPet(event.target.value);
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

  const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("bg-BG", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  const toDateInputValue = (value) => {
    if (!value) return "";
    return new Date(value).toISOString().slice(0, 10);
  };

  const getPetLabel = (pet) => {
    const ownerName = pet.owner?.user?.name || "Unknown owner";
    const ownerEmail = pet.owner?.user?.email || "no email";

    return `${pet.name} — ${pet.species} — ${ownerName} (${ownerEmail})`;
  };

  const getPetOwnerLabel = (pet) => {
    const ownerName = pet.owner?.user?.name || "Unknown owner";
    const ownerEmail = pet.owner?.user?.email || "no email";

    return user?.role === "CLIENT" ? ownerEmail : `${ownerName} - ${ownerEmail}`;
  };

  const petSearchValue = petSearchQuery.trim().toLowerCase();
  const filteredPetOptions = petOptions.filter((pet) => {
    if (!petSearchValue) return true;

    const searchable = [
      pet.name,
      pet.species,
      pet.breed,
      pet.owner?.user?.name,
      pet.owner?.user?.email,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchable.includes(petSearchValue);
  });

  const selectedPet = petOptions.find((pet) => pet.id === selectedPetId);

  const canManageRecord = (record) => {
    if (!record) return false;

    if (user?.role === "ADMIN") {
      return true;
    }

    if (user?.role === "DOCTOR") {
      return user?.doctorProfile?.id === record.doctorId;
    }

    return false;
  };

  const canManageAppointment = (appointment) => {
    if (user?.role === "ADMIN") {
      return true;
    }

    if (user?.role === "DOCTOR") {
      return user?.doctorProfile?.id === appointment.doctorId;
    }

    return false;
  };

  const canAddRecordToAppointment = (appointment) => {
    if (!canCreateMedicalRecord) return false;
    if (!canManageAppointment(appointment)) return false;
    if (appointment.medicalRecord) return false;
    if (appointment.status === "CANCELLED") return false;

    return true;
  };

  const getRecordDoctorName = (record) => {
    return record?.doctor?.user?.name || "Unknown doctor";
  };

  const handleCreateRecordChange = (appointmentId, event) => {
    const { name, value, type, checked } = event.target;

    setCreateRecordForms((prev) => ({
      ...prev,
      [appointmentId]: {
        ...prev[appointmentId],
        [name]: type === "checkbox" ? checked : value,
      },
    }));
  };

  const handleCreateMedicalRecord = async (event, appointmentId) => {
    event.preventDefault();

    const form = createRecordForms[appointmentId] || emptyRecordForm;

    if (!form.diagnosis) {
      setError("Diagnosis is required");
      return;
    }

    try {
      setSubmittingRecordId(appointmentId);
      setError("");
      setSuccessMessage("");

      await api.post("/medical-records", {
        appointmentId,
        diagnosis: form.diagnosis,
        treatment: form.treatment,
        recommendations: form.recommendations,
        followUpRequired: form.followUpRequired,
        followUpDate: form.followUpDate || null,
      });

      setSuccessMessage("Medical record created successfully");
      setOpenCreateRecordFor("");

      setCreateRecordForms((prev) => ({
        ...prev,
        [appointmentId]: emptyRecordForm,
      }));

      await fetchPetTimeline(selectedPetId);

      if (user?.role === "DOCTOR") {
        await fetchAppointments();
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to create medical record"
      );
    } finally {
      setSubmittingRecordId("");
    }
  };

  const toggleEditRecord = (record) => {
    if (openEditRecordFor === record.id) {
      setOpenEditRecordFor("");
      return;
    }

    setEditRecordForms((prev) => ({
      ...prev,
      [record.id]: {
        diagnosis: record.diagnosis || "",
        treatment: record.treatment || "",
        recommendations: record.recommendations || "",
        followUpRequired: Boolean(record.followUpRequired),
        followUpDate: toDateInputValue(record.followUpDate),
      },
    }));

    setOpenEditRecordFor(record.id);
  };

  const handleEditRecordChange = (recordId, event) => {
    const { name, value, type, checked } = event.target;

    setEditRecordForms((prev) => ({
      ...prev,
      [recordId]: {
        ...prev[recordId],
        [name]: type === "checkbox" ? checked : value,
      },
    }));
  };

  const handleUpdateMedicalRecord = async (event, recordId) => {
    event.preventDefault();

    const form = editRecordForms[recordId];

    if (!form?.diagnosis) {
      setError("Diagnosis is required");
      return;
    }

    try {
      setUpdatingRecordId(recordId);
      setError("");
      setSuccessMessage("");

      await api.put(`/medical-records/${recordId}`, {
        diagnosis: form.diagnosis,
        treatment: form.treatment,
        recommendations: form.recommendations,
        followUpRequired: form.followUpRequired,
        followUpDate: form.followUpDate || null,
      });

      setSuccessMessage("Medical record updated successfully");
      setOpenEditRecordFor("");

      await fetchPetTimeline(selectedPetId);
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to update medical record"
      );
    } finally {
      setUpdatingRecordId("");
    }
  };

  const handlePrescriptionChange = (recordId, event) => {
    const { name, value } = event.target;

    setPrescriptionForms((prev) => ({
      ...prev,
      [recordId]: {
        ...prev[recordId],
        [name]: value,
      },
    }));
  };

  const handlePrescriptionProductSearch = (recordId, value) => {
    setOpenProductSearchFor(recordId);
    setPrescriptionProductSearch((prev) => ({
      ...prev,
      [recordId]: value,
    }));
    setPrescriptionForms((prev) => ({
      ...prev,
      [recordId]: {
        ...prev[recordId],
        productId: "",
      },
    }));
  };

  const handleSelectPrescriptionProduct = (recordId, product) => {
    setPrescriptionForms((prev) => ({
      ...prev,
      [recordId]: {
        ...prev[recordId],
        productId: product.id,
        title: prev[recordId]?.title || "",
      },
    }));
    setPrescriptionProductSearch((prev) => ({
      ...prev,
      [recordId]: product.name,
    }));
    setOpenProductSearchFor("");
  };

  const handleAddPrescription = async (recordId) => {
    const form = prescriptionForms[recordId] || emptyPrescriptionForm;

    if (!form.title && !form.productId) {
      setError("Prescription title or product is required");
      return;
    }

    try {
      setSubmittingPrescriptionId(recordId);
      setError("");
      setSuccessMessage("");

      await api.post(`/medical-records/${recordId}/prescriptions`, {
        productId: form.productId || null,
        title: form.title,
        dosage: form.dosage,
        instructions: form.instructions,
        validUntil: form.validUntil || null,
      });

      setSuccessMessage("Prescription added successfully");

      setPrescriptionForms((prev) => ({
        ...prev,
        [recordId]: emptyPrescriptionForm,
      }));
      setPrescriptionProductSearch((prev) => ({
        ...prev,
        [recordId]: "",
      }));

      setOpenPrescriptionFor("");
      await fetchPetTimeline(selectedPetId);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to add prescription");
    } finally {
      setSubmittingPrescriptionId("");
    }
  };

  const handleAttachmentChange = (recordId, event) => {
    setAttachmentFiles((prev) => ({
      ...prev,
      [recordId]: Array.from(event.target.files),
    }));
  };

  const handleUploadAttachments = async (recordId) => {
    const files = attachmentFiles[recordId] || [];

    if (!files.length) {
      setError("Please select at least one file");
      return;
    }

    try {
      setUploadingAttachmentId(recordId);
      setError("");
      setSuccessMessage("");

      const uploadData = new FormData();

      files.forEach((file) => {
        uploadData.append("files", file);
      });

      await api.post(`/medical-records/${recordId}/attachments`, uploadData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setSuccessMessage("Files uploaded successfully");

      setAttachmentFiles((prev) => ({
        ...prev,
        [recordId]: [],
      }));

      setOpenUploadFor("");
      await fetchPetTimeline(selectedPetId);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to upload files");
    } finally {
      setUploadingAttachmentId("");
    }
  };

  const renderRecordForm = (appointmentId) => {
    const form = createRecordForms[appointmentId] || emptyRecordForm;

    return (
      <form
        className="inline-form"
        onSubmit={(event) => handleCreateMedicalRecord(event, appointmentId)}
      >
        <h4>Add Medical Record</h4>

        <textarea
          name="diagnosis"
          placeholder="Diagnosis"
          value={form.diagnosis || ""}
          onChange={(event) => handleCreateRecordChange(appointmentId, event)}
          required
        />

        <textarea
          name="treatment"
          placeholder="Treatment"
          value={form.treatment || ""}
          onChange={(event) => handleCreateRecordChange(appointmentId, event)}
        />

        <textarea
          name="recommendations"
          placeholder="Recommendations"
          value={form.recommendations || ""}
          onChange={(event) => handleCreateRecordChange(appointmentId, event)}
        />

        <label className="checkbox-row">
          <input
            type="checkbox"
            name="followUpRequired"
            checked={Boolean(form.followUpRequired)}
            onChange={(event) => handleCreateRecordChange(appointmentId, event)}
          />
          Follow-up required
        </label>

        {form.followUpRequired && (
          <input
            type="date"
            name="followUpDate"
            value={form.followUpDate || ""}
            onChange={(event) => handleCreateRecordChange(appointmentId, event)}
          />
        )}

        <button type="submit" disabled={submittingRecordId === appointmentId}>
          {submittingRecordId === appointmentId ? "Creating..." : "Save Record"}
        </button>
      </form>
    );
  };

  const renderEditRecordForm = (record) => {
    const form = editRecordForms[record.id] || emptyRecordForm;

    return (
      <form
        className="inline-form"
        onSubmit={(event) => handleUpdateMedicalRecord(event, record.id)}
      >
        <h4>Edit Medical Record</h4>

        <textarea
          name="diagnosis"
          placeholder="Diagnosis"
          value={form.diagnosis || ""}
          onChange={(event) => handleEditRecordChange(record.id, event)}
          required
        />

        <textarea
          name="treatment"
          placeholder="Treatment"
          value={form.treatment || ""}
          onChange={(event) => handleEditRecordChange(record.id, event)}
        />

        <textarea
          name="recommendations"
          placeholder="Recommendations"
          value={form.recommendations || ""}
          onChange={(event) => handleEditRecordChange(record.id, event)}
        />

        <label className="checkbox-row">
          <input
            type="checkbox"
            name="followUpRequired"
            checked={Boolean(form.followUpRequired)}
            onChange={(event) => handleEditRecordChange(record.id, event)}
          />
          Follow-up required
        </label>

        {form.followUpRequired && (
          <input
            type="date"
            name="followUpDate"
            value={form.followUpDate || ""}
            onChange={(event) => handleEditRecordChange(record.id, event)}
          />
        )}

        <div className="inline-actions">
          <button type="submit" disabled={updatingRecordId === record.id}>
            {updatingRecordId === record.id ? "Saving..." : "Save Changes"}
          </button>

          <button type="button" onClick={() => setOpenEditRecordFor("")}>
            Cancel
          </button>
        </div>
      </form>
    );
  };

  const renderPrescriptionForm = (recordId) => {
    const form = prescriptionForms[recordId] || emptyPrescriptionForm;
    const availablePrescriptionProducts = inventoryProducts.filter(
      (product) => product.isActive && product.stock > 0
    );
    const selectedProduct = availablePrescriptionProducts.find(
      (product) => product.id === form.productId
    );
    const productSearchValue =
      prescriptionProductSearch[recordId] ?? selectedProduct?.name ?? "";
    const filteredPrescriptionProducts = availablePrescriptionProducts
      .filter((product) => {
        const query = productSearchValue.trim().toLowerCase();

        if (!query) return true;

        return [product.name, product.category?.name, product.description]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .slice(0, 8);

    return (
      <div className="inline-form">
        <h4>Add Prescription</h4>

        <div
          className="prescription-product-search"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setOpenProductSearchFor("");
            }
          }}
        >
          <input
            type="search"
            placeholder="Search product from inventory..."
            value={productSearchValue}
            onFocus={() => setOpenProductSearchFor(recordId)}
            onChange={(event) =>
              handlePrescriptionProductSearch(recordId, event.target.value)
            }
          />

          {openProductSearchFor === recordId && !form.productId && (
            <div className="prescription-product-menu">
              {filteredPrescriptionProducts.length === 0 ? (
                <p>No available products found.</p>
              ) : (
                filteredPrescriptionProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    tabIndex={0}
                    onClick={() => handleSelectPrescriptionProduct(recordId, product)}
                  >
                    <span>{product.name}</span>
                    <small>
                      {product.category?.name || "No category"} |{" "}
                      {product.stock} in stock
                    </small>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <input
          type="text"
          name="title"
          placeholder="Prescription title for custom item"
          value={form.title || ""}
          onChange={(event) => handlePrescriptionChange(recordId, event)}
        />

        <input
          type="text"
          name="dosage"
          placeholder="Dosage, e.g. 1 tablet per day"
          value={form.dosage || ""}
          onChange={(event) => handlePrescriptionChange(recordId, event)}
        />

        <textarea
          name="instructions"
          placeholder="Instructions"
          value={form.instructions || ""}
          onChange={(event) => handlePrescriptionChange(recordId, event)}
        />

        <input
          type="date"
          name="validUntil"
          value={form.validUntil || ""}
          onChange={(event) => handlePrescriptionChange(recordId, event)}
        />

        <button
          type="button"
          disabled={submittingPrescriptionId === recordId}
          onClick={() => handleAddPrescription(recordId)}
        >
          {submittingPrescriptionId === recordId
            ? "Adding..."
            : "Add Prescription"}
        </button>
      </div>
    );
  };

  const renderUploadForm = (recordId) => {
    return (
      <div className="inline-form">
        <h4>Upload Attachments</h4>

        <input
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(event) => handleAttachmentChange(recordId, event)}
        />

        <button
          type="button"
          disabled={uploadingAttachmentId === recordId}
          onClick={() => handleUploadAttachments(recordId)}
        >
          {uploadingAttachmentId === recordId ? "Uploading..." : "Upload Files"}
        </button>
      </div>
    );
  };

  const renderMedicalRecord = (appointment) => {
    const record = appointment.medicalRecord;

    if (!record) {
      return (
        <div className="no-record-box">
          <h3>No Medical Record</h3>
          <p>No medical record has been added for this appointment yet.</p>

          {canAddRecordToAppointment(appointment) && (
            <button
              type="button"
              className="primary-small-button"
              onClick={() =>
                setOpenCreateRecordFor(
                  openCreateRecordFor === appointment.id ? "" : appointment.id
                )
              }
            >
              {openCreateRecordFor === appointment.id
                ? "Close Form"
                : "Add Medical Record"}
            </button>
          )}

          {!canManageAppointment(appointment) && user?.role === "DOCTOR" && (
            <p className="muted-text">
              This appointment belongs to another doctor. You can view it, but you cannot
              add or edit its medical record.
            </p>
          )}

          {canManageAppointment(appointment) && appointment.status === "CANCELLED" && (
            <p className="muted-text">
              Medical record cannot be added for cancelled appointments.
            </p>
          )}

          {openCreateRecordFor === appointment.id &&
            renderRecordForm(appointment.id)}
        </div>
      );
    }

    return (
      <div className="record-content">
        <div className="record-header">
          <div>
            <h3>{record.diagnosis}</h3>
            <p>
              Doctor: {getRecordDoctorName(record)} | Created:{" "}
              {formatDateTime(record.createdAt)}
              {record.updatedAt && ` | Updated: ${formatDateTime(record.updatedAt)}`}
            </p>
          </div>

          {record.followUpRequired && (
            <span className="follow-up-badge">
              Follow-up: {formatDate(record.followUpDate)}
            </span>
          )}
        </div>

        {openEditRecordFor === record.id ? (
          renderEditRecordForm(record)
        ) : (
          <>
            <div className="record-section">
              <h4>Treatment</h4>
              <p>{record.treatment || "No treatment added."}</p>
            </div>

            <div className="record-section">
              <h4>Recommendations</h4>
              <p>{record.recommendations || "No recommendations added."}</p>
            </div>
          </>
        )}

        <div className="record-section">
          <h4>Prescriptions</h4>

          {record.prescriptions?.length ? (
            <ul>
              {record.prescriptions.map((prescription) => (
                <li key={prescription.id}>
                  <strong>{prescription.title}</strong>
                  {prescription.dosage ? ` — ${prescription.dosage}` : ""}
                  {prescription.instructions
                    ? ` — ${prescription.instructions}`
                    : ""}
                  {prescription.validUntil
                    ? ` — valid until ${formatDate(prescription.validUntil)}`
                    : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p>No prescriptions added.</p>
          )}
        </div>

        <div className="record-section">
          <h4>Attachments</h4>

          {record.attachments?.length ? (
            <ul>
              {record.attachments.map((attachment) => (
                <li key={attachment.id}>
                  <a
                    href={`http://localhost:5000${attachment.filePath}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {attachment.originalName}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>No attachments uploaded.</p>
          )}
        </div>

        {canManageRecord(record) && (
          <div className="record-actions">
            <button type="button" onClick={() => toggleEditRecord(record)}>
              {openEditRecordFor === record.id ? "Close Edit" : "Edit Record"}
            </button>

            <button
              type="button"
              onClick={() =>
                setOpenPrescriptionFor(
                  openPrescriptionFor === record.id ? "" : record.id
                )
              }
            >
              {openPrescriptionFor === record.id
                ? "Close Prescription"
                : "Add Prescription"}
            </button>

            <button
              type="button"
              onClick={() =>
                setOpenUploadFor(openUploadFor === record.id ? "" : record.id)
              }
            >
              {openUploadFor === record.id ? "Close Upload" : "Upload Files"}
            </button>
          </div>
        )}

        {!canManageRecord(record) && user?.role === "DOCTOR" && (
          <p className="muted-text">
            This record was created by another doctor. You can read it, but only
            its author or admin can edit it, add prescriptions or upload files.
          </p>
        )}

        {openPrescriptionFor === record.id && renderPrescriptionForm(record.id)}
        {openUploadFor === record.id && renderUploadForm(record.id)}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="page-card">
        <h1>Medical Records</h1>
        <p>Loading medical records page...</p>
      </div>
    );
  }

  return (
    <div className="medical-records-page">
      <div className="page-card">
        <div className="medical-records-header">
          <div className="medical-records-title">
            <h1>Patient History</h1>
            <p>
              Select a pet to view all appointments and related medical records.
            </p>
          </div>
        </div>

        <section className="medical-pet-picker" aria-label="Select pet">
          <div className="medical-pet-picker-top">
            <div>
              <span className="section-eyebrow">Patient</span>
              <h2>{selectedPet ? selectedPet.name : "Choose a pet"}</h2>
              <p>
                {selectedPet
                  ? `${selectedPet.species || "Unknown species"}${
                      selectedPet.breed ? ` - ${selectedPet.breed}` : ""
                    }`
                  : "Pick a patient to load appointments, prescriptions and files."}
              </p>
            </div>

            <div className="medical-pet-search">
              <label htmlFor="medical-pet-search">Search pet</label>
              <input
                id="medical-pet-search"
                type="search"
                placeholder="Name, species, owner..."
                value={petSearchQuery}
                onChange={(event) => setPetSearchQuery(event.target.value)}
              />
            </div>
          </div>

          <div className="pet-card-picker">
            {filteredPetOptions.map((pet) => (
              <button
                key={pet.id}
                type="button"
                className={`pet-choice-card ${
                  selectedPetId === pet.id ? "active" : ""
                }`}
                onClick={() => handleSelectPet(pet.id)}
              >
                <span className="pet-choice-avatar">
                  {pet.name?.charAt(0)?.toUpperCase() || "P"}
                </span>
                <span className="pet-choice-content">
                  <strong>{pet.name}</strong>
                  <span>
                    {pet.species || "Unknown species"}
                    {pet.breed ? ` - ${pet.breed}` : ""}
                  </span>
                  <small>{getPetOwnerLabel(pet)}</small>
                </span>
              </button>
            ))}
          </div>

          {petOptions.length === 0 && (
            <p className="pet-picker-empty">No pets are available yet.</p>
          )}

          {petOptions.length > 0 && filteredPetOptions.length === 0 && (
            <p className="pet-picker-empty">No pets match this search.</p>
          )}

          <select
            className="pet-select-fallback"
            value={selectedPetId}
            onChange={handlePetChange}
            aria-label="Select pet"
          >
            <option value="">Select pet</option>
            {petOptions.map((pet) => (
              <option key={pet.id} value={pet.id}>
                {getPetLabel(pet)}
              </option>
            ))}
          </select>
        </section>

        {error && <p className="alert alert-error">{error}</p>}
        {successMessage && (
          <p className="alert alert-success">{successMessage}</p>
        )}

        {!selectedPetId ? (
          <p>Please select a pet to view timeline.</p>
        ) : timelineLoading ? (
          <p>Loading timeline...</p>
        ) : timeline.length === 0 ? (
          <div className="no-record-yet">
            <h3>No record yet</h3>
            <p>
              This pet does not have active appointments or medical records yet.
            </p>
          </div>
        ) : (
          <div className="timeline-list">
            {timeline.map((appointment) => (
              <div key={appointment.id} className="timeline-item">
                <div className="timeline-left">
                  <div className="timeline-dot"></div>

                  <h2>Appointment</h2>
                  <p>
                    <strong>Appointment:</strong>{" "}
                    {formatDateTime(appointment.startTime)}
                  </p>
                  <p>
                    <strong>Doctor:</strong>{" "}
                    {appointment.doctor?.user?.name || "-"}
                  </p>
                  <p>
                    <strong>Service:</strong>{" "}
                    {appointment.service?.name || "-"}
                  </p>
                  <p>
                    <strong>Room:</strong> {appointment.room?.name || "-"}
                  </p>
                  <p>
                    <strong>Reason:</strong> {appointment.reason || "-"}
                  </p>

                  <span
                    className={`appointment-status ${appointment.status.toLowerCase()}`}
                  >
                    {appointment.status}
                  </span>
                </div>

                <div className="timeline-right">
                  <h2>Medical Record</h2>
                  {renderMedicalRecord(appointment)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MedicalRecordsPage;
