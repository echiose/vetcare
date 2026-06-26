import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import "./DashboardStats.css";
import "./ClientDashboard.css";

const ClientDashboard = () => {
  const navigate = useNavigate();
const { user } = useAuth();
  const [pets, setPets] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [stats, setStats] = useState({
    pets: 0,
    upcomingAppointments: 0,
    pendingRequests: 0,
    notifications: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [appointmentsModal, setAppointmentsModal] = useState(null);

  const fetchClientDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [petsResponse, appointmentsResponse, notificationsResponse] =
        await Promise.all([
          api.get("/pets"),
          api.get("/appointments"),
          api.get("/notifications/my"),
        ]);

      const petsData = petsResponse.data.data;
      const appointmentsData = appointmentsResponse.data.data;
      const notificationsData = notificationsResponse.data.data;

      const now = new Date();

      const upcomingAppointments = appointmentsData.filter((appointment) => {
        return (
          new Date(appointment.startTime) > now &&
          appointment.status === "CONFIRMED"
        );
      });

      const pendingRequests = appointmentsData.filter((appointment) => {
        return appointment.status === "REQUESTED";
      });

      setPets(petsData);
      setAppointments(appointmentsData);
      setNotifications(notificationsData);

      setStats({
        pets: petsData.length,
        upcomingAppointments: upcomingAppointments.length,
        pendingRequests: pendingRequests.length,
        notifications: notificationsData.length,
      });
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to fetch client dashboard data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClientDashboardData();
  }, []);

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

  const extractPetNameFromBody = (body = "") => {
    const match = body.match(/Pet:\s*(.+)/i);

    if (!match?.[1]) return "Unknown pet";

    return match[1].trim();
  };

  const nextAppointment = useMemo(() => {
    const now = new Date();

    return appointments
      .filter(
        (appointment) =>
          new Date(appointment.startTime) > now &&
          appointment.status === "CONFIRMED"
      )
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))[0];
  }, [appointments]);

  const upcomingAppointmentsList = useMemo(() => {
    const now = new Date();

    return appointments
      .filter(
        (appointment) =>
          new Date(appointment.startTime) > now &&
          appointment.status === "CONFIRMED"
      )
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  }, [appointments]);

  const pendingRequestsList = useMemo(() => {
    return appointments
      .filter((appointment) => appointment.status === "REQUESTED")
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  }, [appointments]);


  const careReminders = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const getLatestVaccinationsByName = (vaccinations = []) => {
      const latestByName = new Map();

      vaccinations.forEach((vaccination) => {
        const vaccineKey = (vaccination.vaccineName || vaccination.name || "")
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

    const vaccineReminders = pets.flatMap((pet) => {
      const vaccinations = getLatestVaccinationsByName(pet.vaccinations || []);

      return vaccinations
        .filter((vaccination) => {
          if (!vaccination.nextDueDate) return false;

          const dueDate = new Date(vaccination.nextDueDate);
          dueDate.setHours(0, 0, 0, 0);

          const daysUntilDue = Math.ceil(
            (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
          );

          return daysUntilDue <= 30;
        })
        .map((vaccination) => ({
          id: `vaccine-${vaccination.id}`,
          type: "VACCINE",
          title:
            vaccination.name ||
            vaccination.vaccineName ||
            "Upcoming vaccination",
          petName: pet.name,
          petId: pet.id,
          date: vaccination.nextDueDate,
          description:
            new Date(vaccination.nextDueDate) < today
              ? "Overdue vaccine"
              : "Upcoming vaccine due date",
        }));
    });

    const followUpReminders = notifications
      .filter((notification) => notification.type === "FOLLOW_UP_REMINDER")
      .map((notification) => ({
        id: `follow-up-${notification.id}`,
        type: "FOLLOW_UP",
        title: notification.subject || "Follow-up reminder",
        petName:
          notification.pet?.name ||
          notification.medicalRecord?.pet?.name ||
          notification.appointment?.pet?.name ||
          extractPetNameFromBody(notification.body),
        date: notification.scheduledAt || notification.createdAt,
        description: "Follow-up care reminder",
      }));

    return [...vaccineReminders, ...followUpReminders]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 5);
  }, [pets, notifications]);


  if (loading) {
    return (
      <div className="page-card">
        <h1>Client Dashboard</h1>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="page-card dashboard-welcome-card">
        <div>
          <h1>Welcome, {user?.name}!</h1>
          <p>
            View your pets, upcoming appointments, appointment requests and
            notifications.
          </p>
        </div>

        <button type="button" onClick={fetchClientDashboardData}>
          Refresh
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="client-stats-grid">
        <div className="dashboard-card client-stat-card">
          <span>My Pets</span>
          <strong className="success-text">{stats.pets}</strong>

          <div className="client-stat-footer">
            <small>Registered pets</small>

            <button type="button" onClick={() => navigate("/client/pets")}>
              View All
            </button>
          </div>
        </div>

        <div className="dashboard-card client-stat-card">
          <span>Upcoming Appointments</span>
          <strong className="info-text">{stats.upcomingAppointments}</strong>

          <div className="client-stat-footer">
            <small>Confirmed future visits</small>

            <button
              type="button"
              onClick={() => setAppointmentsModal("upcoming")}
            >
              View All
            </button>
          </div>
        </div>

        <div className="dashboard-card client-stat-card">
          <span>Pending Requests</span>
          <strong className="warning-text">{stats.pendingRequests}</strong>

          <div className="client-stat-footer">
            <small>Waiting for confirmation</small>

            <button
              type="button"
              onClick={() => setAppointmentsModal("pending")}
            >
              View All
            </button>
          </div>
        </div>

        <div className="dashboard-card client-stat-card">
          <span>Notifications</span>
          <strong className="info-text">{stats.notifications}</strong>

          <div className="client-stat-footer">
            <small>Email notification logs</small>

            <button type="button" onClick={() => navigate("/client/notifications")}>
              View All
            </button>
          </div>
        </div>
      </div>

      <div className="client-main-grid">
        <div className="dashboard-card next-client-appointment-card">
          <h2>Next Appointment</h2>

          {!nextAppointment ? (
            <div className="client-empty-box">
              <h3>No upcoming appointments</h3>
              <p>You do not have any confirmed upcoming appointments.</p>

              <button
                type="button"
                onClick={() => navigate("/client/appointments")}
              >
                Create Appointment
              </button>
            </div>
          ) : (
            <div className="next-client-appointment">
              <div className="client-pet-avatar-large">
                {nextAppointment.pet?.name?.charAt(0)?.toUpperCase() || "P"}
              </div>

              <div className="next-client-info">
                <h3>{nextAppointment.pet?.name || "Unknown pet"}</h3>
                <p>{nextAppointment.service?.name || "No service"}</p>

                <div className="next-client-details">
                  <div>
                    <span>Doctor</span>
                    <strong>{nextAppointment.doctor?.user?.name || "-"}</strong>
                  </div>

                  <div>
                    <span>Date</span>
                    <strong>{formatDateTime(nextAppointment.startTime)}</strong>
                  </div>

                  <div>
                    <span>Room</span>
                    <strong>{nextAppointment.room?.name || "-"}</strong>
                  </div>

                  <div>
                    <span>Status</span>
                    <strong>{nextAppointment.status}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/client/appointments")}
                >
                  View Appointments
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="dashboard-card care-reminders-card">
          <div className="client-card-header">
            <h2>Care Reminders</h2>

            <button
              type="button"
              onClick={() => navigate("/client/notifications")}
            >
              View All
            </button>
          </div>

          {careReminders.length === 0 ? (
            <div className="client-empty-box">
              <h3>No Care Reminders</h3>
              <p>No upcoming vaccines or follow-up reminders yet.</p>
            </div>
          ) : (
            <div className="care-reminder-list">
              {careReminders.map((reminder) => (
                <div
                  key={reminder.id}
                  className={`care-reminder-item ${reminder.type.toLowerCase()}`}
                >
                  <div className="care-reminder-icon">
                    {reminder.type === "VACCINE" ? "V" : "F"}
                  </div>

                  <div className="care-reminder-content">
                    <span className="care-reminder-type">
                      {reminder.type === "VACCINE"
                        ? "Upcoming Vaccine"
                        : "Follow-up Reminder"}
                    </span>

                    <strong>{reminder.title}</strong>

                    <p>Pet: {reminder.petName}</p>

                    <small>
                      {reminder.type === "VACCINE"
                        ? `Due Date: ${formatDate(reminder.date)}`
                        : `Follow-up Date: ${formatDate(reminder.date)}`}
                    </small>

                    {reminder.petId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/client/pets/${reminder.petId}`)}
                      >
                        Open Pet Profile
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>


      {appointmentsModal && (
        <div
          className="client-modal-overlay"
          onClick={() => setAppointmentsModal(null)}
        >
          <div
            className="client-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="client-modal-header">
              <div>
                <h2>
                  {appointmentsModal === "upcoming"
                    ? "Upcoming Appointments"
                    : "Pending Requests"}
                </h2>

                <p>
                  {appointmentsModal === "upcoming"
                    ? "Confirmed future appointments sorted by date."
                    : "Appointment requests waiting for confirmation."}
                </p>
              </div>

              <button
                type="button"
                className="client-modal-close"
                onClick={() => setAppointmentsModal(null)}
              >
                ×
              </button>
            </div>

            {appointmentsModal === "upcoming" &&
              upcomingAppointmentsList.length === 0 && (
                <div className="client-modal-empty">
                  <h3>No Appointments</h3>
                  <p>You do not have upcoming confirmed appointments.</p>
                </div>
              )}

            {appointmentsModal === "pending" &&
              pendingRequestsList.length === 0 && (
                <div className="client-modal-empty">
                  <h3>No Requests</h3>
                  <p>You do not have appointment requests waiting for confirmation.</p>
                </div>
              )}

            <div className="client-modal-list">
              {(appointmentsModal === "upcoming"
                ? upcomingAppointmentsList
                : pendingRequestsList
              ).map((appointment) => (
                <div key={appointment.id} className="client-modal-appointment">
                  <div className="client-modal-pet-avatar">
                    {appointment.pet?.name?.charAt(0)?.toUpperCase() || "P"}
                  </div>

                  <div className="client-modal-appointment-info">
                    <h3>{appointment.pet?.name || "Unknown pet"}</h3>
                    <p>{appointment.service?.name || "No service"}</p>

                    <div className="client-modal-details">
                      <span>
                        <strong>Doctor:</strong>{" "}
                        {appointment.doctor?.user?.name || "-"}
                      </span>

                      <span>
                        <strong>Date:</strong>{" "}
                        {formatDateTime(appointment.startTime)}
                      </span>

                      <span>
                        <strong>Room:</strong> {appointment.room?.name || "-"}
                      </span>

                      <span>
                        <strong>Status:</strong>{" "}
                        <span
                          className={`dashboard-status ${appointment.status.toLowerCase()}`}
                        >
                          {appointment.status}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ClientDashboard;
