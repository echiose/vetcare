import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import "./ReceptionDashboard.css";

const ReceptionDashboard = () => {
  const navigate = useNavigate();

  const [todayAppointments, setTodayAppointments] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [services, setServices] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const todayInput = useMemo(() => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localDate = new Date(today.getTime() - offset * 60 * 1000);

    return localDate.toISOString().slice(0, 10);
  }, []);

  const formatTime = (dateString) => {
    if (!dateString) return "-";

    return new Date(dateString).toLocaleTimeString("bg-BG", {
      timeZone: "Europe/Sofia",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";

    return new Date(dateString).toLocaleDateString("bg-BG", {
      timeZone: "Europe/Sofia",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const getOwnerName = (appointment) => {
    return (
      appointment.owner?.user?.name ||
      appointment.pet?.owner?.user?.name ||
      "Unknown owner"
    );
  };

  const getDoctorName = (appointment) => {
    return appointment.doctor?.user?.name || "Unknown doctor";
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        todayAppointmentsResponse,
        pendingRequestsResponse,
        roomsResponse,
        servicesResponse,
      ] = await Promise.all([
        api.get("/appointments", {
          params: {
            date: todayInput,
          },
        }),
        api.get("/appointments", {
          params: {
            status: "REQUESTED",
          },
        }),
        api.get("/rooms"),
        api.get("/clinic-services"),
      ]);

      setTodayAppointments(todayAppointmentsResponse.data.data || []);
      setPendingRequests(pendingRequestsResponse.data.data || []);
      setRooms(roomsResponse.data.data || []);
      setServices(servicesResponse.data.data || []);
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to fetch reception dashboard data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [todayInput]);

  const visibleTodayAppointments = todayAppointments
    .filter((appointment) => appointment.status !== "CANCELLED")
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  const confirmedTodayCount = visibleTodayAppointments.filter(
    (appointment) => appointment.status === "CONFIRMED"
  ).length;

  const completedTodayCount = visibleTodayAppointments.filter(
    (appointment) => appointment.status === "COMPLETED"
  ).length;

  const activeRoomsCount = rooms.filter((room) => room.isActive).length;
  const activeServicesCount = services.filter((service) => service.isActive).length;

  const latestPendingRequests = pendingRequests
    .filter((appointment) => appointment.status === "REQUESTED")
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
    .slice(0, 5);

  const handleCreateAppointmentClick = () => {
    navigate("/reception/appointments?action=create");
  };

  if (loading) {
    return (
      <div className="reception-dashboard">
        <div className="page-card">
          <h1>Reception Dashboard</h1>
          <p>Loading reception dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="reception-dashboard">
      <div className="page-card reception-dashboard-header">
        <div>
          <h1>Reception Dashboard</h1>
          <p>
            Manage appointment requests, today&apos;s visits and clinic schedule.
          </p>
        </div>

        <button type="button" onClick={fetchDashboardData}>
          Refresh
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="reception-stats-grid">
        <div className="reception-stat-card urgent">
          <span>Pending Requests</span>
          <strong>{pendingRequests.length}</strong>
          <p>Appointments waiting for confirmation</p>
        </div>

        <div className="reception-stat-card">
          <span>Today&apos;s Appointments</span>
          <strong>{visibleTodayAppointments.length}</strong>
          <p>Non-cancelled appointments today</p>
        </div>

        <div className="reception-stat-card">
          <span>Confirmed Today</span>
          <strong>{confirmedTodayCount}</strong>
          <p>Appointments ready for visit</p>
        </div>

        <div className="reception-stat-card success">
          <span>Active Rooms</span>
          <strong>{activeRoomsCount}</strong>
          <p>{activeServicesCount} active services available</p>
        </div>
      </div>

      <div className="reception-quick-actions">
        <button type="button" onClick={handleCreateAppointmentClick}>
          Create Appointment
        </button>
        <Link to="/reception/schedule">Open Schedule</Link>
        <Link to="/reception/rooms">View Rooms</Link>
        <Link to="/reception/services">View Services</Link>
      </div>

      <div className="reception-dashboard-grid">
        <div className="page-card reception-list-card">
          <div className="reception-card-header">
            <div>
              <h2>Pending Requests</h2>
              <p>Requested appointments that need confirmation.</p>
            </div>

           <Link to="/reception/appointments?status=REQUESTED">View All</Link>
          </div>

          {latestPendingRequests.length === 0 ? (
            <div className="reception-empty-box">
              <h3>No pending requests</h3>
              <p>All appointment requests are handled.</p>
            </div>
          ) : (
            <div className="reception-request-list">
              {latestPendingRequests.map((appointment) => (
                <div key={appointment.id} className="reception-request-card">
                  <div>
                    <h3>{appointment.pet?.name || "Unknown pet"}</h3>
                    <p>{appointment.service?.name || "No service"}</p>
                  </div>

                  <div className="reception-request-meta">
                    <span>Owner</span>
                    <strong>{getOwnerName(appointment)}</strong>
                  </div>

                  <div className="reception-request-meta">
                    <span>Doctor</span>
                    <strong>{getDoctorName(appointment)}</strong>
                  </div>

                  <div className="reception-request-meta">
                    <span>Date</span>
                    <strong>
                      {formatDate(appointment.startTime)}{" "}
                      {formatTime(appointment.startTime)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="page-card reception-list-card">
          <div className="reception-card-header">
            <div>
              <h2>Today&apos;s Appointments</h2>
              <p>Appointments scheduled for today.</p>
            </div>

            <Link to="/reception/schedule">View Schedule</Link>
          </div>

          {visibleTodayAppointments.length === 0 ? (
            <div className="reception-empty-box">
              <h3>No appointments today</h3>
              <p>There are no confirmed or requested visits for today.</p>
            </div>
          ) : (
            <div className="reception-today-list">
              {visibleTodayAppointments.map((appointment) => (
                <div key={appointment.id} className="reception-today-row">
                  <div className="reception-time-box">
                    {formatTime(appointment.startTime)}
                  </div>

                  <div className="reception-today-main">
                    <h3>{appointment.pet?.name || "Unknown pet"}</h3>
                    <p>
                      {appointment.service?.name || "No service"} ·{" "}
                      {getDoctorName(appointment)}
                    </p>
                  </div>

                  <div className="reception-room-box">
                    {appointment.room?.name || "No room"}
                  </div>

                  <span
                    className={`reception-status ${appointment.status?.toLowerCase()}`}
                  >
                    {appointment.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="page-card reception-summary-card">
        <h2>Today Summary</h2>

        <div className="reception-summary-grid">
          <div>
            <span>Requested</span>
            <strong>
              {
                visibleTodayAppointments.filter(
                  (appointment) => appointment.status === "REQUESTED"
                ).length
              }
            </strong>
          </div>

          <div>
            <span>Confirmed</span>
            <strong>{confirmedTodayCount}</strong>
          </div>

          <div>
            <span>Completed</span>
            <strong>{completedTodayCount}</strong>
          </div>

          <div>
            <span>Cancelled hidden</span>
            <strong>
              {
                todayAppointments.filter(
                  (appointment) => appointment.status === "CANCELLED"
                ).length
              }
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceptionDashboard;
