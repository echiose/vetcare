import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import "./ServicesPage.css";

const emptyForm = {
  name: "",
  description: "",
  durationMinutes: 30,
  price: "",
};

const ServicesPage = () => {
  const { user } = useAuth();

  const canManageServices = user?.role === "ADMIN";

  const [services, setServices] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [form, setForm] = useState(emptyForm);
  const [editingService, setEditingService] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchServices = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/clinic-services");
      setServices(response.data.data || []);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch services");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const openCreateModal = () => {
    setEditingService(null);
    setForm(emptyForm);
    setError("");
    setSuccessMessage("");
    setShowModal(true);
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setForm({
      name: service.name || "",
      description: service.description || "",
      durationMinutes: service.durationMinutes || 30,
      price: service.price ?? "",
    });
    setError("");
    setSuccessMessage("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingService(null);
    setForm(emptyForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const durationMinutes = Number(form.durationMinutes);
    const price = Number(form.price);

    if (!form.name.trim()) {
      setError("Service name is required");
      return;
    }

    if (Number.isNaN(durationMinutes) || durationMinutes <= 0) {
      setError("Duration must be greater than 0");
      return;
    }

    if (Number.isNaN(price) || price < 0) {
      setError("Price cannot be negative");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        durationMinutes,
        price,
      };

      if (editingService) {
        await api.put(`/clinic-services/${editingService.id}`, payload);
        setSuccessMessage("Service updated successfully");
      } else {
        await api.post("/clinic-services", payload);
        setSuccessMessage("Service created successfully");
      }

      closeModal();
      await fetchServices();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to save service");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (service) => {
    try {
      setError("");
      setSuccessMessage("");

      await api.patch(`/clinic-services/${service.id}/status`);

      setSuccessMessage(
        service.isActive
          ? "Service deactivated successfully"
          : "Service activated successfully"
      );

      await fetchServices();
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to update service status"
      );
    }
  };

  const activeServicesCount = services.filter((service) => service.isActive).length;
  const inactiveServicesCount = services.length - activeServicesCount;

  const filteredServices = services.filter((service) => {
    if (statusFilter === "ACTIVE") {
      return service.isActive;
    }

    if (statusFilter === "INACTIVE") {
      return !service.isActive;
    }

    return true;
  });

  if (loading) {
    return (
      <div className="services-page">
        <div className="page-card">
          <h1>Services</h1>
          <p>Loading services...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="services-page">
      <div className="page-card services-top-card">
        <div>
          <h1>Clinic Services</h1>
          <p>
            Manage services, prices and duration used for appointments and free
            slots.
          </p>
        </div>

        <div className="services-top-actions">
          <button
            type="button"
            onClick={fetchServices}
            className="secondary-service-button"
          >
            Refresh
          </button>

          {canManageServices && (
            <button type="button" onClick={openCreateModal}>
              Create Service
            </button>
          )}
        </div>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      {/* <div className="services-stats-grid">
        <div className="services-stat-card">
          <span>Total Services</span>
          <strong>{services.length}</strong>
        </div>

        <div className="services-stat-card">
          <span>Active</span>
          <strong className="success-text">{activeServicesCount}</strong>
        </div>

        <div className="services-stat-card">
          <span>Inactive</span>
          <strong className="danger-text">{inactiveServicesCount}</strong>
        </div>
      </div> */}

      <div className="page-card services-list-card">
        <div className="services-list-header">
          <div>
            <h2>All Services</h2>
            <p>Filter clinic services by current status.</p>
          </div>
        </div>

        <div className="service-status-tabs">
          <button
            type="button"
            className={statusFilter === "ALL" ? "active" : ""}
            onClick={() => setStatusFilter("ALL")}
          >
            All <span>{services.length}</span>
          </button>

          <button
            type="button"
            className={statusFilter === "ACTIVE" ? "active" : ""}
            onClick={() => setStatusFilter("ACTIVE")}
          >
            Active <span>{activeServicesCount}</span>
          </button>

          <button
            type="button"
            className={statusFilter === "INACTIVE" ? "active" : ""}
            onClick={() => setStatusFilter("INACTIVE")}
          >
            Inactive <span>{inactiveServicesCount}</span>
          </button>
        </div>

        {filteredServices.length === 0 ? (
          <div className="services-empty-state">
            <h3>No services found</h3>
            <p>
              {statusFilter === "ACTIVE"
                ? "No active services found."
                : statusFilter === "INACTIVE"
                  ? "No inactive services found."
                  : "Create the first clinic service."}
            </p>
          </div>
        ) : (
          <div className="services-grid">
            {filteredServices.map((service) => (
              <div
                className={`service-card ${!service.isActive ? "inactive" : ""}`}
                key={service.id}
              >
                <div className="service-card-header">
                  <div className="service-card-title-wrap">
                    <h3 className="service-card-title">{service.name}</h3>

                    <div className="service-card-badges">
                      <span
                        className={`service-status-badge ${service.isActive ? "active" : "inactive"
                          }`}
                      >
                        {service.isActive ? "Active" : "Inactive"}
                      </span>

                      <span className="service-duration-badge">
                        {service.durationMinutes} min
                      </span>
                    </div>
                  </div>

                  <div className="service-price">
                    {Number(service.price || 0).toFixed(2)} €
                  </div>
                </div>

                <p className="service-card-description">
                  {service.description || "No description added."}
                </p>

                {canManageServices && (
                  <div className="service-card-actions">
                    <button
                      type="button"
                      className="service-btn service-btn-edit"
                      onClick={() => openEditModal(service)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className={`service-btn ${service.isActive
                        ? "service-btn-danger"
                        : "service-btn-success"
                        }`}
                      onClick={() => handleToggleStatus(service)}
                    >
                      {service.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="service-modal-overlay" onClick={closeModal}>
          <div
            className="service-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="service-modal-header">
              <div>
                <h2>{editingService ? "Edit Service" : "Create Service"}</h2>
                <p>
                  Service duration is used to calculate appointment end time and
                  free slots.
                </p>
              </div>

              <button type="button" onClick={closeModal}>
                ×
              </button>
            </div>

            <form className="service-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Service Name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="General examination"
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Short description of this clinic service"
                />
              </div>

              <div className="service-form-grid">
                <div className="form-group">
                  <label>Duration Minutes</label>
                  <input
                    type="number"
                    name="durationMinutes"
                    value={form.durationMinutes}
                    onChange={handleChange}
                    min="5"
                    step="5"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Price</label>
                  <input
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    placeholder="30.00"
                    required
                  />
                </div>
              </div>

              <div className="service-modal-actions">
                <button type="submit" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingService
                      ? "Save Changes"
                      : "Create Service"}
                </button>

                <button
                  type="button"
                  className="secondary-service-button"
                  onClick={closeModal}
                >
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

export default ServicesPage;
