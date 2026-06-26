import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import "./DoctorSchedulePage.css";

const DEFAULT_WORK_START_HOUR = 9;
const DEFAULT_WORK_END_HOUR = 17;
const DEFAULT_SLOT_MINUTES = 30;
const PIXELS_PER_MINUTE = 1.4;

function startOfWeek(date) {
    const d = new Date(date);
    const day = d.getDay(); // 0=Sun, 1=Mon
    const diff = day === 0 ? -6 : 1 - day; // start Monday
    d.setDate(d.getDate() + diff);
    d.setHours(0, 0, 0, 0);
    return d;
}

function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

function formatDateLabel(date) {
    return date.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "2-digit",
        month: "short",
    });
}

function formatTopDate(date) {
    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
}

function formatTime(dateString) {
    return new Date(dateString).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
    });
}
function formatDate(dateString) {
    if (!dateString) return "-";

    return new Date(dateString).toLocaleDateString("bg-BG", {
        timeZone: "Europe/Sofia",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });
}

function formatAppointmentTimeRange(startTime, endTime) {
    if (!startTime || !endTime) return "-";

    const start = new Date(startTime).toLocaleTimeString("bg-BG", {
        timeZone: "Europe/Sofia",
        hour: "2-digit",
        minute: "2-digit",
    });

    const end = new Date(endTime).toLocaleTimeString("bg-BG", {
        timeZone: "Europe/Sofia",
        hour: "2-digit",
        minute: "2-digit",
    });

    return `${start} - ${end}`;
}

function getOwnerName(appointment) {
    return (
        appointment.owner?.user?.name ||
        appointment.pet?.owner?.user?.name ||
        "Unknown owner"
    );
}

function getOwnerEmail(appointment) {
    return (
        appointment.owner?.user?.email ||
        appointment.pet?.owner?.user?.email ||
        "-"
    );
}

function getOwnerPhone(appointment) {
    return (
        appointment.owner?.phone ||
        appointment.owner?.user?.phone ||
        appointment.pet?.owner?.phone ||
        appointment.pet?.owner?.user?.phone ||
        "-"
    );
}

function isSameDay(a, b) {
    const d1 = new Date(a);
    const d2 = new Date(b);

    return (
        d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate()
    );
}

export default function DoctorSchedulePage() {
    const [clinicSettings, setClinicSettings] = useState(null);

    const workStartHour =
        clinicSettings?.workStartHour ?? DEFAULT_WORK_START_HOUR;

    const workEndHour =
        clinicSettings?.workEndHour ?? DEFAULT_WORK_END_HOUR;
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedAppointment, setSelectedAppointment] = useState(null);

    const [weekStart, setWeekStart] = useState(startOfWeek(new Date()));

    const weekDays = useMemo(() => {
        return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
    }, [weekStart]);

    const hours = useMemo(() => {
        return Array.from(
            { length: workEndHour - workStartHour + 1 },
            (_, index) => {
                const hour = workStartHour + index;
                return `${String(hour).padStart(2, "0")}:00`;
            }
        );
    }, [workStartHour, workEndHour]);

    const calendarHeight = (workEndHour - workStartHour) * 60 * PIXELS_PER_MINUTE;

    useEffect(() => {
        fetchSchedule();
        fetchClinicSettings();
    }, [weekStart]);

    const fetchSchedule = async () => {
        try {
            setLoading(true);
            setError("");

            const from = new Date(weekStart);
            const to = addDays(weekStart, 6);
            to.setHours(23, 59, 59, 999);

            // Если у тебя уже есть endpoint только для врача — используй его.
            // Например: /appointments/doctor-schedule
            // Ниже универсальный пример:
            const response = await api.get("/appointments", {
                params: {
                    from: from.toISOString(),
                    to: to.toISOString(),
                },
            });

            const data = response.data?.data || response.data || [];
            setAppointments(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setError("Failed to load doctor schedule.");
        } finally {
            setLoading(false);
        }
    };
    const fetchClinicSettings = async () => {
        try {
            const response = await api.get("/clinic-settings");

            setClinicSettings(response.data.data);
        } catch (error) {
            console.error("Failed to fetch clinic settings:", error);

            setClinicSettings({
                workStartHour: DEFAULT_WORK_START_HOUR,
                workEndHour: DEFAULT_WORK_END_HOUR,
                appointmentSlotMinutes: DEFAULT_SLOT_MINUTES,
            });
        }
    };

    const handleCompleteAppointment = async (appointmentId) => {
        try {
            setError("");

            await api.patch(`/appointments/${appointmentId}/status`, {
                status: "COMPLETED",
            });

            setSelectedAppointment(null);
            await fetchSchedule();
        } catch (error) {
            setError(
                error.response?.data?.message || "Failed to complete appointment"
            );
        }
    };

    const filteredAppointments = useMemo(() => {
        return appointments
            .filter((appointment) => appointment.status !== "CANCELLED")
            .filter((appointment) => {
                const start = new Date(appointment.startTime);
                const hour = start.getHours();
                return hour >= workStartHour && hour < workEndHour;
            })
            .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    }, [appointments]);

    const getAppointmentsForDay = (day) => {
        return filteredAppointments.filter((appointment) =>
            isSameDay(appointment.startTime, day)
        );
    };

    const getAppointmentStyle = (appointment) => {
        const start = new Date(appointment.startTime);
        const end = new Date(appointment.endTime);

        const startMinutes = start.getHours() * 60 + start.getMinutes();
        const endMinutes = end.getHours() * 60 + end.getMinutes();

        const visibleStart = workStartHour * 60;
        const visibleEnd = workEndHour * 60;

        const clampedStart = Math.max(startMinutes, visibleStart);
        const clampedEnd = Math.min(endMinutes, visibleEnd);

        const top = (clampedStart - visibleStart) * PIXELS_PER_MINUTE;
        const height = Math.max((clampedEnd - clampedStart) * PIXELS_PER_MINUTE, 56);

        return {
            top: `${top}px`,
            height: `${height}px`,
        };
    };

    const goToPreviousWeek = () => {
        setWeekStart((prev) => addDays(prev, -7));
    };

    const goToNextWeek = () => {
        setWeekStart((prev) => addDays(prev, 7));
    };

    const goToCurrentWeek = () => {
        setWeekStart(startOfWeek(new Date()));
    };

    return (
        <div className="doctor-schedule-page">
            <div className="doctor-schedule-header-card">
                <div>
                    <h1>Doctor Schedule</h1>
                    <p>Weekly calendar with appointments from 09:00 to 17:00.</p>
                </div>

                <div className="doctor-schedule-toolbar">
                    <button
                        className="schedule-nav-button secondary"
                        onClick={goToPreviousWeek}
                    >
                        Previous
                    </button>

                    <button
                        className="schedule-nav-button secondary"
                        onClick={goToCurrentWeek}
                    >
                        Current Week
                    </button>

                    <button
                        className="schedule-nav-button secondary"
                        onClick={goToNextWeek}
                    >
                        Next
                    </button>

                    <button className="schedule-nav-button primary" onClick={fetchSchedule}>
                        Refresh
                    </button>
                </div>
            </div>

            <div className="doctor-schedule-week-label">
                Week of {formatTopDate(weekStart)}
            </div>

            {loading ? (
                <div className="doctor-schedule-empty">Loading schedule...</div>
            ) : error ? (
                <div className="doctor-schedule-error">{error}</div>
            ) : (
                <div className="doctor-schedule-board">
                    <div className="doctor-schedule-grid">
                        <div className="schedule-corner-cell">Time</div>

                        {weekDays.map((day) => (
                            <div key={day.toISOString()} className="schedule-day-header">
                                {formatDateLabel(day)}
                            </div>
                        ))}

                        <div
                            className="schedule-time-column"
                            style={{ height: `${calendarHeight}px` }}
                        >
                            {hours.map((hour, index) => (
                                <div
                                    key={hour}
                                    className="schedule-time-label"
                                    style={{
                                        top: `${index * 60 * PIXELS_PER_MINUTE}px`,
                                    }}
                                >
                                    {hour}
                                </div>
                            ))}
                        </div>

                        {weekDays.map((day) => {
                            const dayAppointments = getAppointmentsForDay(day);

                            return (
                                <div
                                    key={day.toISOString() + "-body"}
                                    className="schedule-day-column"
                                    style={{ height: `${calendarHeight}px` }}
                                >
                                    {Array.from({ length: workEndHour - workStartHour }, (_, index) => (
                                        <div
                                            key={index}
                                            className="schedule-hour-line"
                                            style={{
                                                top: `${index * 60 * PIXELS_PER_MINUTE}px`,
                                            }}
                                        />
                                    ))}

                                    {/* {dayAppointments.length === 0 && (
                                        <div className="schedule-day-empty">No appointments</div>
                                    )} */}

                                    {dayAppointments.map((appointment) => (
                                        <div
                                            key={appointment.id}
                                            className={`schedule-appointment-card status-${appointment.status?.toLowerCase() || "default"
                                                }`}
                                            style={getAppointmentStyle(appointment)}
                                            onClick={() => setSelectedAppointment(appointment)}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                    setSelectedAppointment(appointment);
                                                }
                                            }}
                                        >
                                            <div className="schedule-appointment-time">
                                                {formatTime(appointment.startTime)} -{" "}
                                                {formatTime(appointment.endTime)}
                                            </div>

                                            <div className="schedule-appointment-room">
                                                {appointment.room?.name || "No cabinet"}
                                            </div>

                                            <div className="schedule-appointment-pet">
                                                {appointment.pet?.name || "Unknown pet"}
                                            </div>

                                            <div className="schedule-appointment-service">
                                                {appointment.service?.name || "No procedure"}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
            {selectedAppointment && (
                <div
                    className="schedule-modal-overlay"
                    onClick={() => setSelectedAppointment(null)}
                >
                    <div
                        className="schedule-modal-card"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="schedule-modal-header">
                            <h2>Appointment Details</h2>

                            <button
                                type="button"
                                className="schedule-modal-close"
                                onClick={() => setSelectedAppointment(null)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="schedule-patient-main-info">
                            <div className="schedule-patient-avatar">
                                {selectedAppointment.pet?.name?.charAt(0)?.toUpperCase() || "P"}
                            </div>

                            <div>
                                <h3>{selectedAppointment.pet?.name || "Unknown pet"}</h3>
                                <p>
                                    {selectedAppointment.pet?.species || "-"}
                                    {selectedAppointment.pet?.breed
                                        ? ` • ${selectedAppointment.pet.breed}`
                                        : ""}
                                </p>
                            </div>
                        </div>

                        <div className="schedule-patient-details-grid">
                            <div>
                                <span>Owner</span>
                                <strong>{getOwnerName(selectedAppointment)}</strong>
                            </div>

                            <div>
                                <span>Email</span>
                                <strong>{getOwnerEmail(selectedAppointment)}</strong>
                            </div>

                            <div>
                                <span>Phone</span>
                                <strong>{getOwnerPhone(selectedAppointment)}</strong>
                            </div>

                            <div>
                                <span>Gender</span>
                                <strong>{selectedAppointment.pet?.gender || "-"}</strong>
                            </div>

                            <div>
                                <span>Date of Birth</span>
                                <strong>{formatDate(selectedAppointment.pet?.birthDate)}</strong>
                            </div>

                            <div>
                                <span>Appointment</span>
                                <strong>
                                    {formatAppointmentTimeRange(
                                        selectedAppointment.startTime,
                                        selectedAppointment.endTime
                                    )}
                                </strong>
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

                        <div className="schedule-patient-section">
                            <h4>Reason</h4>
                            <p>{selectedAppointment.reason || "No reason added."}</p>
                        </div>

                        <div className="schedule-patient-section">
                            <h4>Allergies</h4>

                            {selectedAppointment.pet?.allergies?.length ? (
                                <div className="schedule-tags">
                                    {selectedAppointment.pet.allergies.map((allergy) => (
                                        <span key={allergy.id} className="schedule-allergy-tag">
                                            {allergy.name || allergy.allergen || "Allergy"}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p>No allergies added.</p>
                            )}
                        </div>

                        <div className="schedule-patient-section">
                            <h4>Vaccinations</h4>

                            {selectedAppointment.pet?.vaccinations?.length ? (
                                <div className="schedule-vaccination-cards">
                                    {selectedAppointment.pet.vaccinations.map((vaccination) => (
                                        <div key={vaccination.id} className="schedule-vaccination-card">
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
                                    ))}
                                </div>
                            ) : (
                                <p>No vaccinations added.</p>
                            )}
                        </div>
                        <div className="schedule-patient-section"> {selectedAppointment?.status === "CONFIRMED" && (
                            <button
                                type="button"
                                className="complete-appointment-button"
                                onClick={() => handleCompleteAppointment(selectedAppointment.id)}
                            >
                                Complete Appointment
                            </button>
                        )}</div>
                    </div>
                </div>
            )}
        </div>
    );
}