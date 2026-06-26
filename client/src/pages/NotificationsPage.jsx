import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./NotificationsPage.css";

const NotificationsPage = () => {
  const { user } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [testEmail, setTestEmail] = useState("");

  const [loading, setLoading] = useState(true);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isAdmin = user?.role === "ADMIN";
  const isClient = user?.role === "CLIENT";

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const endpoint = isAdmin ? "/notifications" : "/notifications/my";

      const response = await api.get(endpoint);

      setNotifications(response.data.data);
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to fetch notifications"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [user?.role]);

  const handleSendTestEmail = async (event) => {
    event.preventDefault();

    if (!testEmail) {
      setError("Email is required");
      return;
    }

    try {
      setSendingTestEmail(true);
      setError("");
      setSuccessMessage("");

      await api.post("/notifications/test-email", {
        email: testEmail,
      });

      setSuccessMessage("Test email sent successfully");
      setTestEmail("");
    } catch (error) {
      setError(error.response?.data?.message || "Failed to send test email");
    } finally {
      setSendingTestEmail(false);
    }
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

  const getOwnerName = (notification) => {
    return notification.owner?.user?.name || "-";
  };

  const getOwnerEmail = (notification) => {
    return notification.owner?.user?.email || notification.recipientEmail || "-";
  };

  const getClientNotificationTitle = (notification) => {
    switch (notification.type) {
      case "APPOINTMENT_CONFIRMATION":
        return "Appointment confirmed";
      case "APPOINTMENT_CANCELLED":
        return "Appointment cancelled";
      case "APPOINTMENT_REMINDER":
        return "Appointment reminder";
      default:
        return notification.subject || "Clinic notification";
    }
  };

  const getClientNotificationDescription = (notification) => {
    if (!notification.body) return "No additional details.";

    return notification.body
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .join(" ");
  };

  const clientNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      return notification.status !== "FAILED";
    });
  }, [notifications]);

  if (loading) {
    return (
      <div className="page-card">
        <h1>Notifications</h1>
        <p>Loading notifications...</p>
      </div>
    );
  }

  return (
    <div className="notifications-page">
      <div className="page-card notifications-top-card">
        <div>
          <h1>{isClient ? "Notifications" : "Notifications / Emails"}</h1>
          <p>
            {isClient
              ? "Follow appointment confirmations, cancellations and reminders from the clinic."
              : "View email notifications, appointment confirmations, reminders and system email logs."}
          </p>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={fetchNotifications}
        >
          Refresh
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      {isAdmin && (
        <div className="page-card test-email-card">
          <h2>Send Test Email</h2>

          <form onSubmit={handleSendTestEmail} className="test-email-form">
            <input
              type="email"
              placeholder="test@example.com"
              value={testEmail}
              onChange={(event) => setTestEmail(event.target.value)}
              required
            />

            <button type="submit" disabled={sendingTestEmail}>
              {sendingTestEmail ? "Sending..." : "Send Test Email"}
            </button>
          </form>
        </div>
      )}

      {isClient ? (
        <div className="page-card client-notifications-card">
          <div className="client-notifications-header">
            <div>
              <h2>My Notifications</h2>
              <p>Recent clinic messages related to your appointments.</p>
            </div>

            <span>{clientNotifications.length}</span>
          </div>

          {clientNotifications.length === 0 ? (
            <div className="client-notifications-empty">
              <h3>No notifications yet</h3>
              <p>Appointment updates and reminders will appear here.</p>
            </div>
          ) : (
            <div className="client-notifications-list">
              {clientNotifications.map((notification) => (
                <article key={notification.id} className="client-notification-item">
                  <div
                    className={`client-notification-icon ${notification.type.toLowerCase()}`}
                  >
                    {getClientNotificationTitle(notification).charAt(0)}
                  </div>

                  <div className="client-notification-content">
                    <div className="client-notification-title-row">
                      <h3>{getClientNotificationTitle(notification)}</h3>
                      <time>{formatDateTime(notification.sentAt || notification.createdAt)}</time>
                    </div>

                    <p className="client-notification-subject">
                      {notification.subject}
                    </p>

                    <p className="client-notification-body">
                      {getClientNotificationDescription(notification)}
                    </p>

                    {notification.scheduledAt && (
                      <span className="client-notification-meta">
                        Scheduled for {formatDateTime(notification.scheduledAt)}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="page-card">
          <h2>{isAdmin ? "All Notifications" : "My Notifications"}</h2>

          <div className="table-wrapper">
            <table className="notifications-table">
              <thead>
                <tr>
                  {isAdmin && <th>Owner</th>}
                  <th>Recipient</th>
                  <th>Type</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Scheduled At</th>
                  <th>Sent At</th>
                  <th>Created At</th>
                  <th>Error</th>
                </tr>
              </thead>

              <tbody>
                {notifications.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? "9" : "8"}>No notifications found</td>
                  </tr>
                ) : (
                  notifications.map((notification) => (
                    <tr key={notification.id}>
                      {isAdmin && <td>{getOwnerName(notification)}</td>}

                      <td>{getOwnerEmail(notification)}</td>

                      <td>
                        <span
                          className={`notification-type ${notification.type.toLowerCase()}`}
                        >
                          {notification.type}
                        </span>
                      </td>

                      <td>{notification.subject}</td>

                      <td>
                        <span
                          className={`notification-status ${notification.status.toLowerCase()}`}
                        >
                          {notification.status}
                        </span>
                      </td>

                      <td>{formatDateTime(notification.scheduledAt)}</td>
                      <td>{formatDateTime(notification.sentAt)}</td>
                      <td>{formatDateTime(notification.createdAt)}</td>
                      <td>{notification.errorMessage || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
