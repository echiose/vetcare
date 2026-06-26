import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import "./DashboardStats.css";
import "./DoctorDashboard.css";

const DoctorDashboard = () => {
  const navigate = useNavigate();
const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const [stats, setStats] = useState({
    todayAppointments: 0,
    upcomingConfirmed: 0,
    completedThisMonth: 0,
    newPatientsThisMonth: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getSofiaDateKey = (dateValue) => {
    if (!dateValue) return "";

    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(dateValue));
  };

  const isToday = (dateValue) => {
    if (!dateValue) return false;

    return getSofiaDateKey(dateValue) === getSofiaDateKey(new Date());
  };
  const isThisMonth = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();

    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  };
  const isCurrentMonth = (dateValue) => {
    if (!dateValue) return false;

    const date = new Date(dateValue);
    const now = new Date();

    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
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

  const formatTime = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleTimeString("bg-BG", {
      timeZone: "Europe/Sofia",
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

  const fetchDoctorDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/appointments");
      const appointmentsData = response.data.data;

      const now = new Date();

      const todayList = appointmentsData
        .filter(
          (appointment) =>
            isToday(appointment.startTime) && appointment.status !== "CANCELLED"
        )
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

      const upcomingConfirmed = appointmentsData.filter((appointment) => {
        return (
          new Date(appointment.startTime) > now &&
          appointment.status === "CONFIRMED"
        );
      });

      const completedThisMonth = appointmentsData.filter((appointment) => {
        return (
          isCurrentMonth(appointment.startTime) &&
          appointment.status === "COMPLETED"
        );
      });

      const thisMonthActiveAppointments = appointmentsData.filter((appointment) => {
        return (
          isCurrentMonth(appointment.startTime) &&
          appointment.status !== "CANCELLED"
        );
      });

      const uniquePetIdsThisMonth = new Set(
        thisMonthActiveAppointments.map((appointment) => appointment.petId)
      );

      const newPatientsThisMonth = uniquePetIdsThisMonth.size;

      setAppointments(appointmentsData);
      setTodayAppointments(todayList);
      setSelectedAppointment(todayList[0] || null);

      setStats({
        todayAppointments: todayList.length,
        upcomingConfirmed: upcomingConfirmed.length,
        completedThisMonth: completedThisMonth.length,
        newPatientsThisMonth: newPatientsThisMonth,
      });
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to fetch doctor dashboard data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorDashboardData();
  }, []);

  const handleOpenMedicalRecords = (petId) => {
    navigate(`/doctor/medical-records?petId=${petId}`);
  };

  if (loading) {
    return (
      <div className="page-card">
        <h1>Doctor Dashboard</h1>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  const selectedPet = selectedAppointment?.pet;
  const selectedOwner = selectedAppointment?.owner;

  return (
    <div className="dashboard-page">
      <div className="page-card dashboard-welcome-card">
        <div>
          <h1>Welcome, {user?.name}!</h1>
          <p>
            View today’s appointments, patient details and quick access to
            medical records.
          </p>
        </div>

        <button type="button" onClick={fetchDoctorDashboardData}>
          Refresh
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="doctor-top-stats">
        <div className="dashboard-card doctor-stat-card">
          <span>Today’s Appointments</span>
          <strong className="info-text">{stats.todayAppointments}</strong>
          <small>Scheduled for today</small>
        </div>

        <div className="dashboard-card doctor-stat-card">
          <span>Upcoming Confirmed</span>
          <strong className="success-text">{stats.upcomingConfirmed}</strong>
          <small>Future confirmed visits</small>
        </div>

        <div className="dashboard-card doctor-stat-card">
          <span>Completed This Month</span>
          <strong className="success-text">{stats.completedThisMonth}</strong>
          <small>Finished appointments</small>
        </div>

        <div className="dashboard-card doctor-stat-card">
          <span>New Patients This Month</span>
          <strong className="info-text">{stats.newPatientsThisMonth}</strong>
          <small>Unique pets this month</small>
        </div>
      </div>

      <div className="doctor-main-grid">
        <div className="dashboard-card today-appointments-card">
          <div className="doctor-card-header">
            <div>
              <h2>Today’s Appointments</h2>
              <p>Select an appointment to view patient details.</p>
            </div>

            <span>{todayAppointments.length}</span>
          </div>

          {todayAppointments.length === 0 ? (
            <div className="empty-doctor-box">
              <h3>No appointments for today</h3>
              <p>You do not have scheduled visits today.</p>
            </div>
          ) : (
            <div className="today-appointments-list">
              {todayAppointments.map((appointment) => (
                <button
                  type="button"
                  key={appointment.id}
                  className={`today-appointment-item ${selectedAppointment?.id === appointment.id ? "active" : ""
                    }`}
                  onClick={() => setSelectedAppointment(appointment)}
                >
                  <div className="appointment-pet-avatar">
                    {appointment.pet?.name?.charAt(0)?.toUpperCase() || "P"}
                  </div>

                  <div className="appointment-list-info">
                    <strong>{appointment.pet?.name || "Unknown pet"}</strong>
                    <span>{appointment.service?.name || "No service"}</span>
                    <small>{appointment.owner?.user?.name || "No owner"}</small>
                  </div>

                  <div className="appointment-list-time">
                    <strong>{formatTime(appointment.startTime)}</strong>
                    <span
                      className={`dashboard-status ${appointment.status.toLowerCase()}`}
                    >
                      {appointment.status}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="dashboard-card patient-details-card">
          <div className="doctor-card-header">
            <div>
              <h2>Patient Details</h2>
              <p>Information about the selected appointment.</p>
            </div>
          </div>

          {!selectedAppointment ? (
            <div className="empty-doctor-box">
              <h3>No patient selected</h3>
              <p>Select an appointment from the list to view details.</p>
            </div>
          ) : (
            <>
              <div className="patient-main-info">
                <div className="patient-avatar-large">
                  {selectedPet?.name?.charAt(0)?.toUpperCase() || "P"}
                </div>

                <div>
                  <h3>{selectedPet?.name || "Unknown pet"}</h3>
                  <p>
                    {selectedPet?.species || "-"}
                    {selectedPet?.breed ? ` • ${selectedPet.breed}` : ""}
                  </p>
                </div>
              </div>

              <div className="patient-details-grid">
                <div>
                  <span>Owner</span>
                  <strong>{selectedOwner?.user?.name || "-"}</strong>
                </div>

                <div>
                  <span>Email</span>
                  <strong>{selectedOwner?.user?.email || "-"}</strong>
                </div>

                <div>
                  <span>Phone</span>
                  <strong>{selectedOwner?.user?.phone || "-"}</strong>
                </div>

                <div>
                  <span>Gender</span>
                  <strong>{selectedPet?.gender || "-"}</strong>
                </div>

                <div>
                  <span>Date of Birth</span>
                  <strong>{formatDate(selectedPet?.birthDate)}</strong>
                </div>

                <div>
                  <span>Appointment</span>
                  <strong>{formatDateTime(selectedAppointment.startTime)}</strong>
                </div>

                <div>
                  <span>Room</span>
                  <strong>{selectedAppointment.room?.name || "-"}</strong>
                </div>

                <div>
                  <span>Service</span>
                  <strong>{selectedAppointment.service?.name || "-"}</strong>
                </div>
              </div>

              <div className="patient-section">
                <h4>Reason</h4>
                <p>{selectedAppointment.reason || "No reason added."}</p>
              </div>

              <div className="patient-section">
                <h4>Allergies</h4>

                {selectedPet?.allergies?.length ? (
                  <div className="patient-tags">
                    {selectedPet.allergies.map((allergy) => (
                      <span key={allergy.id} className="tag-danger">
                        {allergy.name || allergy.allergen || "Allergy"}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p>No allergies added.</p>
                )}
              </div>

              <div className="patient-section">
                <h4>Vaccinations</h4>

                {selectedPet?.vaccinations?.length ? (
                  <div className="vaccination-cards">
                    {selectedPet.vaccinations.map((vaccination) => (
                      <div key={vaccination.id} className="vaccination-card">

                        <div className="vaccination-info">
                          <strong>
                            {vaccination.name ||
                              vaccination.vaccineName ||
                              "Vaccination"}
                          </strong>

                          <span>
                            Next due: {formatDate(vaccination.nextDueDate)}
                          </span>

                          {vaccination.dateGiven && (
                            <small>
                              Given: {formatDate(vaccination.dateGiven)}
                            </small>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No vaccinations added.</p>
                )}
              </div>

              <button
                type="button"
                className="open-records-button"
                onClick={() => handleOpenMedicalRecords(selectedPet.id)}
              >
                Open Medical Records
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;