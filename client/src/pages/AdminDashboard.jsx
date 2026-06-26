import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import "./DashboardStats.css";
import "./AdminDashboard.css";

const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    clients: 0,
    staff: 0,
    clientsThisMonth: 0,

    appointmentsThisMonth: 0,
    requestedAppointments: 0,
    confirmedAppointments: 0,
    cancelledAppointments: 0,
    completedAppointments: 0,

    pendingEmails: 0,
    sentEmails: 0,
    failedEmails: 0,

    confirmationEmails: 0,
    cancelledEmails: 0,
    reminderEmails: 0,

    monthRevenue: 0,
  });

  const [recentAppointments, setRecentAppointments] = useState([]);
  const [popularDoctors, setPopularDoctors] = useState([]);
  const [popularServices, setPopularServices] = useState([]);
  const [weeklyAppointments, setWeeklyAppointments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isCurrentMonth = (dateValue) => {
    if (!dateValue) return false;

    const date = new Date(dateValue);
    const now = new Date();

    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
  };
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

    const todayKey = getSofiaDateKey(new Date());
    const appointmentKey = getSofiaDateKey(dateValue);

    return todayKey === appointmentKey;
  };

  const isInPrevious7Days = (dateValue) => {
    if (!dateValue) return false;

    const date = new Date(dateValue);
    const now = new Date();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    return date >= sevenDaysAgo && date <= now;
  };

  const getServicePrice = (service) => {
    if (!service) return 0;

    return Number(
      service.price || 0
    );
  };

  const countByName = (items, getName) => {
    const map = new Map();

    items.forEach((item) => {
      const name = getName(item);

      if (!name || name === "-") return;

      map.set(name, (map.get(name) || 0) + 1);
    });

    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  };

  const buildWeeklyStats = (appointments) => {
    const result = weekDays.map((day) => ({
      day,
      count: 0,
    }));

    appointments
      .filter((appointment) => isInPrevious7Days(appointment.startTime))
      .forEach((appointment) => {
        const date = new Date(appointment.startTime);
        const jsDay = date.getDay();

        const mondayBasedIndex = jsDay === 0 ? 6 : jsDay - 1;

        result[mondayBasedIndex].count += 1;
      });

    return result;
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [usersResponse, appointmentsResponse, notificationsResponse] =
        await Promise.all([
          api.get("/users"),
          api.get("/appointments"),
          api.get("/notifications"),
        ]);

      const users = usersResponse.data.data;
      const appointments = appointmentsResponse.data.data;
      const notifications = notificationsResponse.data.data;

      const clients = users.filter((user) => user.role === "CLIENT");
      const staff = users.filter((user) =>
        ["ADMIN", "DOCTOR", "RECEPTION"].includes(user.role)
      );

      const clientsThisMonth = clients.filter((client) =>
        isCurrentMonth(client.createdAt)
      );

      const thisMonthAppointments = appointments.filter((appointment) =>
        isCurrentMonth(appointment.startTime)
      );

      const activeThisMonthAppointments = thisMonthAppointments.filter(
        (appointment) => appointment.status !== "CANCELLED"
      );

      const monthRevenue = thisMonthAppointments
        .filter((appointment) => appointment.status === "COMPLETED")
        .reduce((sum, appointment) => {
          return sum + getServicePrice(appointment.service);
        }, 0);

      setStats({
        clients: clients.length,
        staff: staff.length,
        clientsThisMonth: clientsThisMonth.length,

        appointmentsThisMonth: thisMonthAppointments.length,

        requestedAppointments: thisMonthAppointments.filter(
          (appointment) => appointment.status === "REQUESTED"
        ).length,

        confirmedAppointments: thisMonthAppointments.filter(
          (appointment) => appointment.status === "CONFIRMED"
        ).length,

        cancelledAppointments: thisMonthAppointments.filter(
          (appointment) => appointment.status === "CANCELLED"
        ).length,

        completedAppointments: thisMonthAppointments.filter(
          (appointment) => appointment.status === "COMPLETED"
        ).length,

        pendingEmails: notifications.filter(
          (notification) => notification.status === "PENDING"
        ).length,

        sentEmails: notifications.filter(
          (notification) => notification.status === "SENT"
        ).length,

        failedEmails: notifications.filter(
          (notification) => notification.status === "FAILED"
        ).length,

        confirmationEmails: notifications.filter(
          (notification) => notification.type === "APPOINTMENT_CONFIRMATION"
        ).length,

        cancelledEmails: notifications.filter(
          (notification) => notification.type === "APPOINTMENT_CANCELLED"
        ).length,

        reminderEmails: notifications.filter(
          (notification) => notification.type === "APPOINTMENT_REMINDER"
        ).length,

        monthRevenue,
      });

      setPopularDoctors(
        countByName(
          activeThisMonthAppointments,
          (appointment) => appointment.doctor?.user?.name || "-"
        )
      );

      setPopularServices(
        countByName(
          activeThisMonthAppointments,
          (appointment) => appointment.service?.name || "-"
        )
      );

      setWeeklyAppointments(buildWeeklyStats(appointments));

      const todayAppointments = appointments
        .filter((appointment) => isToday(appointment.startTime))
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

      setRecentAppointments(todayAppointments);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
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

  const maxWeeklyValue = useMemo(() => {
    const max = Math.max(...weeklyAppointments.map((item) => item.count), 1);
    return max;
  }, [weeklyAppointments]);

  const totalDonut = stats.appointmentsThisMonth;

  const requestedEnd =
    totalDonut > 0 ? (stats.requestedAppointments / totalDonut) * 100 : 0;

  const completedEnd =
    totalDonut > 0
      ? ((stats.requestedAppointments + stats.completedAppointments) /
        totalDonut) *
      100
      : 0;

  const confirmedEnd =
    totalDonut > 0
      ? ((stats.requestedAppointments +
        stats.completedAppointments +
        stats.confirmedAppointments) /
        totalDonut) *
      100
      : 0;

  const donutStyle =
    totalDonut === 0
      ? {
        background: "#e5e7eb",
      }
      : {
        background: `conic-gradient(
          #facc15 0% ${requestedEnd}%,
          #3b82f6 ${requestedEnd}% ${completedEnd}%,
          #22c55e ${completedEnd}% ${confirmedEnd}%,
          #ef4444 ${confirmedEnd}% 100%
        )`,
      };

  if (loading) {
    return (
      <div className="page-card">
        <h1>Admin Dashboard</h1>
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
            Overview of clients, staff profiles, monthly appointments and email
            notifications.
          </p>
        </div>

        <button type="button" onClick={fetchDashboardData}>
          Refresh
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

<div className="admin-dashboard-new-layout">
  <div className="dashboard-top-row">
    <div className="dashboard-card revenue-card">
      <h2>This Month Revenue</h2>
      <strong>{stats.monthRevenue} €</strong>
    </div>

    <div className="dashboard-card emails-card">
      <h2>Emails / Notifications</h2>

      <div className="mini-metrics">
        <div>
          <span>Pending</span>
          <strong className="warning-text">{stats.pendingEmails}</strong>
        </div>

        <div>
          <span>Sent</span>
          <strong className="success-text">{stats.sentEmails}</strong>
        </div>

        <div>
          <span>Failed</span>
          <strong className="danger-text">{stats.failedEmails}</strong>
        </div>
      </div>

      <div className="email-types">
        <span>Confirmations: {stats.confirmationEmails}</span>
        <span>Cancelled: {stats.cancelledEmails}</span>
        <span>Reminders: {stats.reminderEmails}</span>
      </div>
    </div>

    <div className="dashboard-card users-card">
      <h2>Users Overview</h2>

      <div className="mini-metrics">
        <div>
          <span>Clients</span>
          <strong className="success-text">{stats.clients}</strong>
        </div>

        <div>
          <span>Staff Profiles</span>
          <strong className="info-text">{stats.staff}</strong>
        </div>
      </div>

      <div className="clients-this-month">
        New clients this month: <strong>{stats.clientsThisMonth}</strong>
      </div>
    </div>
  </div>

  <div className="dashboard-middle-row">
    <div className="dashboard-card month-overview-card">
      <div className="month-chart-side">
        <h2>This Month</h2>
        <p>Total Appointments: {stats.appointmentsThisMonth}</p>

        <div className="donut-wrapper">
          <div className="donut-chart" style={donutStyle}>
            <div className="donut-hole"></div>
          </div>

          <div className="donut-legend">
            <span className="legend-item requested">
              Pending {stats.requestedAppointments}
            </span>
            <span className="legend-item confirmed">
              Confirmed {stats.confirmedAppointments}
            </span>
            <span className="legend-item completed">
              Completed {stats.completedAppointments}
            </span>
            <span className="legend-item cancelled">
              Cancelled {stats.cancelledAppointments}
            </span>
          </div>
        </div>
      </div>

      <div className="popular-side">
        <h2>Most Popular Doctor</h2>

        {popularDoctors.length === 0 ? (
          <p>No data yet</p>
        ) : (
          <ol>
            {popularDoctors.map((doctor) => (
              <li key={doctor.name}>
                {doctor.name} <span>({doctor.count})</span>
              </li>
            ))}
          </ol>
        )}

        <div className="dashboard-divider"></div>

        <h2>Most Popular Service</h2>

        {popularServices.length === 0 ? (
          <p>No data yet</p>
        ) : (
          <ol>
            {popularServices.map((service) => (
              <li key={service.name}>
                {service.name} <span>({service.count})</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>

    <div className="dashboard-card weekly-chart-card">
      <h2>Appointments Statistics Previous Week</h2>

      <div className="bar-chart">
        {weeklyAppointments.map((item) => (
          <div className="bar-item" key={item.day}>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  height: `${(item.count / maxWeeklyValue) * 100}%`,
                }}
              >
                <span>{item.count}</span>
              </div>
            </div>

            <p>{item.day}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
</div>

      <div className="page-card">
        <h2>Today's Appointments</h2>

        <div className="table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Pet</th>
                <th>Owner</th>
                <th>Doctor</th>
                <th>Service</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {recentAppointments.length === 0 ? (
                <tr>
                  <td colSpan="6">No appointments found for today</td>
                </tr>
              ) : (
                recentAppointments.map((appointment) => (
                  <tr key={appointment.id}>
                    <td>{appointment.pet?.name || "-"}</td>
                    <td>{appointment.owner?.user?.name || "-"}</td>
                    <td>{appointment.doctor?.user?.name || "-"}</td>
                    <td>{appointment.service?.name || "-"}</td>
                    <td>{formatDateTime(appointment.startTime)}</td>
                    <td>
                      <span
                        className={`dashboard-status ${appointment.status.toLowerCase()}`}
                      >
                        {appointment.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;