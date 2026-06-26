import { useEffect, useState } from "react";
import api from "../api/axios";
import "./ClinicSettingsPage.css";

const ClinicSettingsPage = () => {
  const [settings, setSettings] = useState({
    clinicName: "",
    clinicEmail: "",
    supportEmail: "",
    phone: "",
    address: "",
    workStartHour: 9,
    workEndHour: 17,
    appointmentSlotMinutes: 30,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchClinicSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/clinic-settings");
      const data = response.data.data;

      setSettings({
        clinicName: data.clinicName || "VetCare",
        clinicEmail: data.clinicEmail || "",
        supportEmail: data.supportEmail || "",
        phone: data.phone || "",
        address: data.address || "",
        workStartHour: data.workStartHour ?? 9,
        workEndHour: data.workEndHour ?? 17,
        appointmentSlotMinutes: data.appointmentSlotMinutes ?? 30,
      });
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch clinic settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClinicSettings();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setSettings((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const workStartHour = Number(settings.workStartHour);
    const workEndHour = Number(settings.workEndHour);
    const appointmentSlotMinutes = Number(settings.appointmentSlotMinutes);

    if (workStartHour >= workEndHour) {
      setError("Work start hour must be before work end hour");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await api.put("/clinic-settings", {
        ...settings,
        workStartHour,
        workEndHour,
        appointmentSlotMinutes,
      });

      setSuccessMessage("Clinic settings updated successfully");
      await fetchClinicSettings();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update clinic settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="clinic-settings-page">
        <div className="page-card">
          <h1>Clinic Settings</h1>
          <p>Loading clinic settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="clinic-settings-page">
      <div className="page-card clinic-settings-top-card">
        <div>
          <h1>Clinic Settings</h1>
          <p>
            Manage general clinic information, working hours and appointment slot duration.
          </p>
        </div>

        <button type="button" onClick={fetchClinicSettings}>
          Refresh
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      <div className="page-card clinic-settings-card">
        <form onSubmit={handleSubmit} className="clinic-settings-form">
          <div className="clinic-settings-section">
            <h2>General Information</h2>

            <div className="settings-grid">
              <div className="form-group">
                <label>Clinic Name</label>
                <input
                  type="text"
                  name="clinicName"
                  value={settings.clinicName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Clinic Email</label>
                <input
                  type="email"
                  name="clinicEmail"
                  value={settings.clinicEmail}
                  onChange={handleChange}
                  placeholder="clinic@vetcare.com"
                />
              </div>

              <div className="form-group">
                <label>Support Email</label>
                <input
                  type="email"
                  name="supportEmail"
                  value={settings.supportEmail}
                  onChange={handleChange}
                  placeholder="support@vetcare.com"
                />
              </div>

              <div className="form-group">
                <label>Phone</label>
                <input
                  type="text"
                  name="phone"
                  value={settings.phone}
                  onChange={handleChange}
                  placeholder="+359..."
                />
              </div>
            </div>

            <div className="form-group">
              <label>Address</label>
              <textarea
                name="address"
                value={settings.address}
                onChange={handleChange}
                placeholder="Clinic address"
              />
            </div>
          </div>

          <div className="clinic-settings-section">
            <h2>Working Hours</h2>

            <div className="settings-grid">
              <div className="form-group">
                <label>Work Start Hour</label>
                <select
                  name="workStartHour"
                  value={settings.workStartHour}
                  onChange={handleChange}
                >
                  {Array.from({ length: 24 }, (_, hour) => (
                    <option key={hour} value={hour}>
                      {String(hour).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Work End Hour</label>
                <select
                  name="workEndHour"
                  value={settings.workEndHour}
                  onChange={handleChange}
                >
                  {Array.from({ length: 24 }, (_, index) => {
                    const hour = index + 1;

                    return (
                      <option key={hour} value={hour}>
                        {String(hour).padStart(2, "0")}:00
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="form-group">
                <label>Appointment Slot Duration</label>
                <select
                  name="appointmentSlotMinutes"
                  value={settings.appointmentSlotMinutes}
                  onChange={handleChange}
                >
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={20}>20 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>
            </div>

            <div className="clinic-hours-preview">
              <span>Current working time</span>
              <strong>
                {String(settings.workStartHour).padStart(2, "0")}:00 -{" "}
                {String(settings.workEndHour).padStart(2, "0")}:00
              </strong>
              <p>
                Free slots and schedule calendar will use these clinic working hours.
              </p>
            </div>
          </div>

          <div className="clinic-settings-actions">
            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClinicSettingsPage;