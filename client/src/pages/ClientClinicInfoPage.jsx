import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./ClientClinicInfoPage.css";

const emptySettings = {
  clinicName: "VetCare",
  clinicEmail: "",
  supportEmail: "",
  phone: "",
  address: "",
  workStartHour: 9,
  workEndHour: 17,
  appointmentSlotMinutes: 30,
};

const emptyDoctorForm = {
  name: "",
  email: "",
  phone: "",
  specialization: "",
  description: "",
};

const emptyServiceForm = {
  name: "",
  description: "",
  durationMinutes: "",
  price: "",
};

const ClientClinicInfoPage = () => {
  const { user } = useAuth();
  const canEdit = user?.role === "ADMIN";

  const [doctors, setDoctors] = useState([]);
  const [services, setServices] = useState([]);
  const [settings, setSettings] = useState(emptySettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [editingSettings, setEditingSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState(emptySettings);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [doctorForm, setDoctorForm] = useState(emptyDoctorForm);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState(emptyServiceForm);

  const fetchClinicInfo = async () => {
    try {
      setLoading(true);
      setError("");

      const [doctorsResponse, servicesResponse, settingsResponse] =
        await Promise.all([
          api.get("/doctors"),
          api.get("/clinic-services"),
          api.get("/clinic-settings"),
        ]);

      setDoctors(doctorsResponse.data.data || []);
      setServices(servicesResponse.data.data || []);
      setSettings({
        ...emptySettings,
        ...(settingsResponse.data.data || {}),
      });
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch clinic info");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClinicInfo();
  }, []);

  const visibleDoctors = useMemo(() => {
    return doctors
      .filter((doctor) => doctor.user?.isActive)
      .sort((a, b) =>
        (a.user?.name || "").localeCompare(b.user?.name || "")
      );
  }, [doctors]);

  const visibleServices = useMemo(() => {
    return services
      .filter((service) => service.isActive)
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [services]);

  const contactItems = [
    {
      label: "Phone",
      value: settings.phone,
      href: settings.phone ? `tel:${settings.phone}` : "",
    },
    {
      label: "Clinic Email",
      value: settings.clinicEmail,
      href: settings.clinicEmail ? `mailto:${settings.clinicEmail}` : "",
    },
    {
      label: "Support Email",
      value: settings.supportEmail,
      href: settings.supportEmail ? `mailto:${settings.supportEmail}` : "",
    },
    {
      label: "Address",
      value: settings.address,
      href: "",
    },
  ];

  const formatPrice = (price) => {
    if (price === null || price === undefined || price === "") return "-";

    return `${Number(price).toFixed(2)} €`;
  };

  const openSettingsModal = () => {
    setError("");
    setSuccessMessage("");
    setSettingsForm({
      ...emptySettings,
      ...settings,
    });
    setEditingSettings(true);
  };

  const openDoctorModal = (doctor) => {
    setError("");
    setSuccessMessage("");
    setEditingDoctor(doctor);
    setDoctorForm({
      name: doctor.user?.name || "",
      email: doctor.user?.email || "",
      phone: doctor.user?.phone || "",
      specialization: doctor.specialization || "",
      description: doctor.description || "",
    });
  };

  const openServiceModal = (service) => {
    setError("");
    setSuccessMessage("");
    setEditingService(service);
    setServiceForm({
      name: service.name || "",
      description: service.description || "",
      durationMinutes: service.durationMinutes || "",
      price: service.price ?? "",
    });
  };

  const closeModals = () => {
    setEditingSettings(false);
    setEditingDoctor(null);
    setEditingService(null);
    setSettingsForm(emptySettings);
    setDoctorForm(emptyDoctorForm);
    setServiceForm(emptyServiceForm);
  };

  const handleSettingsChange = (event) => {
    const { name, value } = event.target;

    setSettingsForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDoctorChange = (event) => {
    const { name, value } = event.target;

    setDoctorForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleServiceChange = (event) => {
    const { name, value } = event.target;

    setServiceForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSettingsSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await api.put("/clinic-settings", {
        ...settingsForm,
        workStartHour: Number(settingsForm.workStartHour),
        workEndHour: Number(settingsForm.workEndHour),
        appointmentSlotMinutes: Number(settingsForm.appointmentSlotMinutes),
      });

      setSuccessMessage("Clinic information updated successfully");
      closeModals();
      await fetchClinicInfo();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update clinic info");
    } finally {
      setSaving(false);
    }
  };

  const handleDoctorSubmit = async (event) => {
    event.preventDefault();

    if (!editingDoctor?.user?.id) return;

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await api.put(`/users/${editingDoctor.user.id}`, doctorForm);

      setSuccessMessage("Doctor information updated successfully");
      closeModals();
      await fetchClinicInfo();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update doctor");
    } finally {
      setSaving(false);
    }
  };

  const handleServiceSubmit = async (event) => {
    event.preventDefault();

    if (!editingService?.id) return;

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await api.put(`/clinic-services/${editingService.id}`, {
        name: serviceForm.name.trim(),
        description: serviceForm.description.trim(),
        durationMinutes: Number(serviceForm.durationMinutes),
        price: Number(serviceForm.price),
      });

      setSuccessMessage("Service information updated successfully");
      closeModals();
      await fetchClinicInfo();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update service");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="client-clinic-info-page">
        <div className="page-card client-clinic-info-hero">
          <h1>Clinic Info</h1>
          <p>Loading clinic information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="client-clinic-info-page">
      <div className="page-card client-clinic-info-hero">
        <div>
          <h1>Clinic Info</h1>
          <p>
            {canEdit
              ? "Review and update public clinic contacts, doctors and services."
              : "View clinic contacts, available services and the doctors who can help with your pet care."}
          </p>
        </div>

        <button type="button" onClick={fetchClinicInfo}>
          Refresh
        </button>
      </div>

      {error && !editingSettings && !editingDoctor && !editingService && (
        <p className="alert alert-error">{error}</p>
      )}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      <section className="page-card clinic-contact-card">
        <div className="client-clinic-section-header">
          <div>
            <h2>General Information</h2>
            <p>Use these contacts for questions, appointment changes or support.</p>
          </div>

          {canEdit && (
            <button type="button" onClick={openSettingsModal}>
              Edit
            </button>
          )}
        </div>

        <div className="clinic-contact-grid">
          {contactItems.map((item) => (
            <div key={item.label} className="clinic-contact-item">
              <span>{item.label}</span>

              {item.value ? (
                item.href ? (
                  <a href={item.href}>{item.value}</a>
                ) : (
                  <strong>{item.value}</strong>
                )
              ) : (
                <strong>-</strong>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="page-card client-clinic-section">
        <div className="client-clinic-section-header">
          <div>
            <h2>Doctors</h2>
            <p>
              {canEdit
                ? "Active clinic doctors and the public information clients can see."
                : "Active clinic doctors and their contact information."}
            </p>
          </div>
        </div>

        {visibleDoctors.length === 0 ? (
          <div className="client-clinic-empty">
            <h3>No doctors found</h3>
            <p>Doctor information is not available right now.</p>
          </div>
        ) : (
          <div className="client-doctors-grid">
            {visibleDoctors.map((doctor) => (
              <article key={doctor.id} className="client-doctor-card">
                <div className="client-doctor-avatar">
                  {doctor.user?.name?.charAt(0)?.toUpperCase() || "D"}
                </div>

                <div className="client-doctor-main">
                  <h3>{doctor.user?.name || "Unknown doctor"}</h3>
                  <p>{doctor.specialization || "General veterinary care"}</p>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    className="clinic-info-edit-button"
                    onClick={() => openDoctorModal(doctor)}
                  >
                    Edit
                  </button>
                )}

                <div className="client-doctor-details">
                  <div>
                    <span>Phone</span>
                    <strong>{doctor.user?.phone || "-"}</strong>
                  </div>

                  <div>
                    <span>Email</span>
                    <strong>{doctor.user?.email || "-"}</strong>
                  </div>
                </div>

                <p className="client-doctor-description">
                  {doctor.description || "No description added."}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="page-card client-clinic-section">
        <div className="client-clinic-section-header">
          <div>
            <h2>Services</h2>
            <p>
              {canEdit
                ? "Active clinic services and the public details clients can review."
                : "Active services provided by the clinic."}
            </p>
          </div>
        </div>

        {visibleServices.length === 0 ? (
          <div className="client-clinic-empty">
            <h3>No services found</h3>
            <p>Service information is not available right now.</p>
          </div>
        ) : (
          <div className="client-services-grid">
            {visibleServices.map((service) => (
              <article key={service.id} className="client-service-card">
                <div className="client-service-card-header">
                  <h3>{service.name}</h3>
                  <span>{formatPrice(service.price)}</span>
                </div>

                <p>{service.description || "No description added."}</p>

                <div className="client-service-footer">
                  <div className="client-service-meta">
                    <span>{service.durationMinutes} min</span>
                  </div>

                  {canEdit && (
                    <button
                      type="button"
                      className="clinic-info-edit-button"
                      onClick={() => openServiceModal(service)}
                    >
                      Edit
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {canEdit && editingSettings && (
        <div className="clinic-info-modal-overlay" onClick={closeModals}>
          <div
            className="clinic-info-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="clinic-info-modal-header">
              <div>
                <h2>Edit General Information</h2>
                <p>Update the public contacts clients see.</p>
              </div>

              <button type="button" onClick={closeModals}>
                ×
              </button>
            </div>

            {error && <p className="alert alert-error">{error}</p>}

            <form onSubmit={handleSettingsSubmit} className="clinic-info-form">
              <div className="form-group">
                <label>Clinic Name</label>
                <input
                  type="text"
                  name="clinicName"
                  value={settingsForm.clinicName}
                  onChange={handleSettingsChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Clinic Email</label>
                <input
                  type="email"
                  name="clinicEmail"
                  value={settingsForm.clinicEmail}
                  onChange={handleSettingsChange}
                />
              </div>

              <div className="form-group">
                <label>Support Email</label>
                <input
                  type="email"
                  name="supportEmail"
                  value={settingsForm.supportEmail}
                  onChange={handleSettingsChange}
                />
              </div>

              <div className="form-group">
                <label>Phone</label>
                <input
                  type="text"
                  name="phone"
                  value={settingsForm.phone}
                  onChange={handleSettingsChange}
                />
              </div>

              <div className="form-group full-width">
                <label>Address</label>
                <textarea
                  name="address"
                  value={settingsForm.address}
                  onChange={handleSettingsChange}
                />
              </div>

              <div className="clinic-info-modal-actions">
                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button type="button" className="secondary-button" onClick={closeModals}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {canEdit && editingDoctor && (
        <div className="clinic-info-modal-overlay" onClick={closeModals}>
          <div
            className="clinic-info-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="clinic-info-modal-header">
              <div>
                <h2>Edit Doctor</h2>
                <p>Update public doctor information.</p>
              </div>

              <button type="button" onClick={closeModals}>
                ×
              </button>
            </div>

            {error && <p className="alert alert-error">{error}</p>}

            <form onSubmit={handleDoctorSubmit} className="clinic-info-form">
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  name="name"
                  value={doctorForm.name}
                  onChange={handleDoctorChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={doctorForm.email}
                  onChange={handleDoctorChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone</label>
                <input
                  type="text"
                  name="phone"
                  value={doctorForm.phone}
                  onChange={handleDoctorChange}
                />
              </div>

              <div className="form-group">
                <label>Specialization</label>
                <input
                  type="text"
                  name="specialization"
                  value={doctorForm.specialization}
                  onChange={handleDoctorChange}
                />
              </div>

              <div className="form-group full-width">
                <label>Description</label>
                <textarea
                  name="description"
                  value={doctorForm.description}
                  onChange={handleDoctorChange}
                />
              </div>

              <div className="clinic-info-modal-actions">
                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button type="button" className="secondary-button" onClick={closeModals}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {canEdit && editingService && (
        <div className="clinic-info-modal-overlay" onClick={closeModals}>
          <div
            className="clinic-info-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="clinic-info-modal-header">
              <div>
                <h2>Edit Service</h2>
                <p>Update public service information.</p>
              </div>

              <button type="button" onClick={closeModals}>
                ×
              </button>
            </div>

            {error && <p className="alert alert-error">{error}</p>}

            <form onSubmit={handleServiceSubmit} className="clinic-info-form">
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  name="name"
                  value={serviceForm.name}
                  onChange={handleServiceChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Duration Minutes</label>
                <input
                  type="number"
                  name="durationMinutes"
                  min="1"
                  value={serviceForm.durationMinutes}
                  onChange={handleServiceChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Price</label>
                <input
                  type="number"
                  name="price"
                  min="0"
                  step="0.01"
                  value={serviceForm.price}
                  onChange={handleServiceChange}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label>Description</label>
                <textarea
                  name="description"
                  value={serviceForm.description}
                  onChange={handleServiceChange}
                />
              </div>

              <div className="clinic-info-modal-actions">
                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button type="button" className="secondary-button" onClick={closeModals}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientClinicInfoPage;
