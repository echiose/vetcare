import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./DashboardStats.css";
import "./SchedulePage.css";

const DEFAULT_WORK_START_HOUR = 9;
const DEFAULT_WORK_END_HOUR = 17;
const DEFAULT_SLOT_MINUTES = 30;

const SchedulePage = () => {
  const { user } = useAuth();

  const [clinicSettings, setClinicSettings] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [rooms, setRooms] = useState([]);

    const [calendarDate, setCalendarDate] = useState(
      new Date().toISOString().split("T")[0]
    );
    const [calendarAxis, setCalendarAxis] = useState("ROOMS");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedAppointment, setSelectedAppointment] = useState(null);

    const isDoctor = user?.role === "DOCTOR";
    const isAdminOrReception = ["ADMIN", "RECEPTION"].includes(user?.role);

const workStartHour =
    clinicSettings?.workStartHour ?? DEFAULT_WORK_START_HOUR;

  const workEndHour = clinicSettings?.workEndHour ?? DEFAULT_WORK_END_HOUR;

  const slotMinutes =
    clinicSettings?.appointmentSlotMinutes ?? DEFAULT_SLOT_MINUTES;

    const ensureArray = (value) => {
      return Array.isArray(value) ? value : [];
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

    const fetchScheduleData = async () => {
      try {
        setLoading(true);
        setError("");

        const [appointmentsResponse, doctorsResponse, roomsResponse] =
          await Promise.all([
            api.get("/appointments"),
            isAdminOrReception
              ? api.get("/doctors")
              : Promise.resolve({ data: { data: [] } }),
            api.get("/rooms").catch(() => ({ data: { data: [] } })),
          ]);

        setAppointments(ensureArray(appointmentsResponse.data.data));
        setDoctors(ensureArray(doctorsResponse.data.data));
        setRooms(ensureArray(roomsResponse.data.data));
      } catch (error) {
        setError(error.response?.data?.message || "Failed to fetch schedule");
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      fetchScheduleData();
      fetchClinicSettings();
    }, [user?.role]);

    const timeSlots = useMemo(() => {
      return Array.from(
        { length: workEndHour - workStartHour + 1 },
        (_, index) => {
          const hour = workStartHour + index;
          return `${String(hour).padStart(2, "0")}:00`;
        }
      );
    }, [workStartHour, workEndHour]);

    const formatInputDate = (value) => {
      if (!value) return "";

      return new Date(value).toLocaleDateString("en-CA", {
        timeZone: "Europe/Sofia",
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

    const formatTime = (value) => {
      if (!value) return "-";

      return new Date(value).toLocaleTimeString("bg-BG", {
        timeZone: "Europe/Sofia",
        hour: "2-digit",
        minute: "2-digit",
      });
    };

    const formatTimeRange = (appointment) => {
      return `${formatTime(appointment.startTime)} - ${formatTime(
        appointment.endTime
      )}`;
    };

     const formatAppointmentTimeRange = (startTime, endTime) => {
    if (!startTime || !endTime) return "-";

    return `${formatTime(startTime)} - ${formatTime(endTime)}`;
  };

    const getAppointmentStartHour = (appointment) => {
      const time = new Date(appointment.startTime).toLocaleTimeString("en-GB", {
        timeZone: "Europe/Sofia",
        hour: "2-digit",
        minute: "2-digit",
      });

      return Number(time.slice(0, 2));
    };

    const getOwnerName = (appointment) => {
      return (
        appointment.owner?.user?.name ||
        appointment.pet?.owner?.user?.name ||
        "Unknown owner"
      );
    };

    const getOwnerEmail = (appointment) => {
      return (
        appointment.owner?.user?.email ||
        appointment.pet?.owner?.user?.email ||
        "-"
      );
    };

    const getOwnerPhone = (appointment) => {
      return (
        appointment.owner?.phone ||
        appointment.owner?.user?.phone ||
        appointment.pet?.owner?.phone ||
        appointment.pet?.owner?.user?.phone ||
        "-"
      );
    };

    const getPetSpeciesAndBreed = (appointment) => {
      const species = appointment.pet?.species || "-";
      const breed = appointment.pet?.breed;

      return breed ? `${species} • ${breed}` : species;
    };

    const getAllergyName = (allergy) => {
      return allergy.name || allergy.allergen || "Allergy";
    };

    const getVaccinationName = (vaccination) => {
      return vaccination.name || vaccination.vaccineName || "Vaccination";
    };

    const getDoctorName = (doctor) => {
      return doctor.user?.name || doctor.name || "Unknown doctor";
    };

    const getRoomName = (room) => {
      return room.name || room.title || "Unknown room";
    };

    const getAppointmentDoctorName = (appointment) => {
      return appointment.doctor?.user?.name || "No doctor assigned";
    };

    const getAppointmentRoomName = (appointment) => {
      return appointment.room?.name || "No room assigned";
    };

    const selectedDayAppointments = useMemo(() => {
      return appointments
        .filter((appointment) => {
          const appointmentDate = formatInputDate(appointment.startTime);

          return (
            appointmentDate === calendarDate &&
            appointment.status !== "CANCELLED"
          );
        })
        .filter((appointment) => {
          if (!isDoctor) return true;

          if (!appointment.doctor?.userId) return true;

          return appointment.doctor.userId === user?.id;
        })
        .filter((appointment) => {
          const hour = getAppointmentStartHour(appointment);

          return hour >= workStartHour && hour < workEndHour;
        })
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    }, [appointments, calendarDate, isDoctor, user?.id, workStartHour, workEndHour]);

    const doctorDailyStats = useMemo(() => {
      const countMap = new Map();

      selectedDayAppointments.forEach((appointment) => {
        const doctorId = appointment.doctorId || appointment.doctor?.id || "NO_DOCTOR";

        countMap.set(doctorId, (countMap.get(doctorId) || 0) + 1);
      });

      const doctorStats = doctors
        .map((doctor) => {
          const id = doctor.id;

          return {
            id,
            name: getDoctorName(doctor),
            count: countMap.get(id) || 0,
          };
        })
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

      const unassignedCount = countMap.get("NO_DOCTOR") || 0;

      if (unassignedCount > 0) {
        doctorStats.push({
          id: "NO_DOCTOR",
          name: "No doctor assigned",
          count: unassignedCount,
        });
      }

      return doctorStats;
    }, [selectedDayAppointments, doctors]);

    const maxDoctorDailyCount = Math.max(
      ...doctorDailyStats.map((doctor) => doctor.count),
      1
    );

    const fallbackResources = useMemo(() => {
      const resourceMap = new Map();

      selectedDayAppointments.forEach((appointment) => {
        if (isDoctor || calendarAxis === "ROOMS") {
          const id = appointment.roomId || appointment.room?.id || "NO_ROOM";
          const name = getAppointmentRoomName(appointment);

          resourceMap.set(id, { id, name });
          return;
        }

        const id = appointment.doctorId || appointment.doctor?.id || "NO_DOCTOR";
        const name = getAppointmentDoctorName(appointment);

        resourceMap.set(id, { id, name });
      });

      return Array.from(resourceMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }, [selectedDayAppointments, calendarAxis, isDoctor]);

    const calendarResources = useMemo(() => {
      if (isDoctor) {
        return fallbackResources;
      }

      if (calendarAxis === "ROOMS") {
        const roomResources = rooms
          .map((room) => ({
            id: room.id,
            name: getRoomName(room),
          }))
          .sort((a, b) => a.name.localeCompare(b.name));

        const needsNoRoomColumn = selectedDayAppointments.some(
          (appointment) => !appointment.roomId && !appointment.room?.id
        );

        return needsNoRoomColumn
          ? [...roomResources, { id: "NO_ROOM", name: "No room assigned" }]
          : roomResources;
      }

      const doctorResources = doctors
        .map((doctor) => ({
          id: doctor.id,
          name: getDoctorName(doctor),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      const needsNoDoctorColumn = selectedDayAppointments.some(
        (appointment) => !appointment.doctorId && !appointment.doctor?.id
      );

      return needsNoDoctorColumn
        ? [...doctorResources, { id: "NO_DOCTOR", name: "No doctor assigned" }]
        : doctorResources;
 }, [isDoctor, fallbackResources, calendarAxis, rooms, doctors, selectedDayAppointments]);

    const getAppointmentResourceId = (appointment) => {
      if (isDoctor || calendarAxis === "ROOMS") {
        return appointment.roomId || appointment.room?.id || "NO_ROOM";
      }

      return appointment.doctorId || appointment.doctor?.id || "NO_DOCTOR";
    };

    const getAppointmentsForCell = (time, resourceId) => {
      const slotHour = Number(time.slice(0, 2));

      return selectedDayAppointments.filter((appointment) => {
        return (
          getAppointmentStartHour(appointment) === slotHour &&
          getAppointmentResourceId(appointment) === resourceId
        );
      });
    };

    if (loading) {
      return (
        <div className="page-card">
          <h1>Schedule</h1>
          <p>Loading schedule...</p>
        </div>
      );
    }

    return (
      <div className="schedule-page">
        <div className="page-card schedule-top-card">
          <div>
            <h1>Schedule</h1>

            <p>
              {isDoctor
                ? "View your appointments during clinic working hours."
                : "View the clinic schedule by rooms or doctors during working hours."}
            </p>
          </div>

          <div className="schedule-actions">
            <button type="button" onClick={fetchScheduleData}>
              Refresh
            </button>
          </div>
        </div>

        {error && <p className="alert alert-error">{error}</p>}

        <div className="dashboard-card schedule-calendar-card">
          <div className="schedule-calendar-header">
            <div>
              <h2>
                {isDoctor
                  ? "My Daily Schedule"
                  : calendarAxis === "ROOMS"
                    ? "Schedule by Rooms"
                    : "Schedule by Doctors"}
              </h2>

              <p>
                Working hours: {String(workStartHour).padStart(2, "0")}:00 -{" "}
                {String(workEndHour).padStart(2, "0")}:00 · Slots: {slotMinutes} min
              </p>
            </div>

            <div className="schedule-calendar-controls">
              <input
                type="date"
                value={calendarDate}
                onChange={(event) => setCalendarDate(event.target.value)}
              />

              {isAdminOrReception && (
                <select
                  value={calendarAxis}
                  onChange={(event) => setCalendarAxis(event.target.value)}
                >
                  <option value="ROOMS">Rooms</option>
                  <option value="DOCTORS">Doctors</option>
                </select>
              )}
            </div>
          </div>

          {calendarResources.length === 0 ? (
            <div className="schedule-empty-box">
              <h3>No resources</h3>
              <p>
                {isAdminOrReception
                  ? "No rooms or doctors found for this view."
                  : "No appointments found for the selected day."}
              </p>
            </div>
          ) : (
            <div className="resource-calendar">
              <div
                className="resource-calendar-grid"
                style={{
                  gridTemplateColumns: `84px repeat(${calendarResources.length}, minmax(230px, 260px))`,
                }}
              >
                <div className="calendar-time-header">Time</div>

                {calendarResources.map((resource) => (
                  <div key={resource.id} className="calendar-resource-header">
                    {resource.name}
                  </div>
                ))}

                {timeSlots.map((time) => (
                  <div className="calendar-row" key={time}>
                    <div className="calendar-time-cell">{time}</div>

                    {calendarResources.map((resource) => {
                      const cellAppointments = getAppointmentsForCell(
                        time,
                        resource.id
                      );

                      return (
                        <div
                          key={`${time}-${resource.id}`}
                          className="calendar-cell"
                        >
                          {cellAppointments.map((appointment) => (
                            <div
                              key={appointment.id}
                            className={`calendar-appointment ${
                              appointment.status?.toLowerCase() || ""
                            }`}
                              onClick={() => setSelectedAppointment(appointment)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  setSelectedAppointment(appointment);
                                }
                              }}
                            >
                              <div className="calendar-appointment-top">
                                <strong>
                                  {appointment.pet?.name || "Unknown pet"}
                                </strong>

                                <em>{formatTimeRange(appointment)}</em>
                              </div>

                              <span>
                                {appointment.service?.name || "No procedure"}
                              </span>

                              {calendarAxis === "ROOMS" || isDoctor ? (
                                <small>
                                  Doctor: {getAppointmentDoctorName(appointment)}
                                </small>
                              ) : (
                                <small>
                                  Room: {getAppointmentRoomName(appointment)}
                                </small>
                              )}

                              <small>Owner: {getOwnerName(appointment)}</small>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {isAdminOrReception && (
          <div className="dashboard-card doctor-day-stats-card">
            <div className="doctor-day-stats-header">
              <div>
                <h2>Doctor Appointments on {formatDate(calendarDate)}</h2>
               <p>
                Number of non-cancelled appointments for each doctor on this day
              </p>
              </div>

              <div className="doctor-day-total">
                <span>Total</span>
                <strong>{selectedDayAppointments.length}</strong>
              </div>
            </div>

            {doctorDailyStats.length === 0 ? (
              <div className="schedule-empty-box">
                <h3>No doctor data</h3>
                <p>No doctors found.</p>
              </div>
            ) : (
              <div className="doctor-day-stats-list">
                {doctorDailyStats.map((doctor) => (
                  <div key={doctor.id} className="doctor-day-stat-row">
                    <div className="doctor-day-stat-name">{doctor.name}</div>

                    <div className="doctor-day-stat-track">
                      <div
                        className="doctor-day-stat-fill"
                        style={{
                          width:
                            doctor.count === 0
                              ? "0%"
                              : `${(doctor.count / maxDoctorDailyCount) * 100}%`,
                        }}
                      />
                    </div>

                    <div className="doctor-day-stat-count">{doctor.count}</div>
                  </div>
                ))}
              </div>
            )}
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
                  <p>{getPetSpeciesAndBreed(selectedAppointment)}</p>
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
                <h4>
                  {selectedAppointment.status === "CANCELLED"
                    ? "Cancellation Reason"
                    : "Reason"}
                </h4>

                <p>
                  {selectedAppointment.status === "CANCELLED"
                    ? selectedAppointment.cancellationReason || "-"
                    : selectedAppointment.reason || "No reason added."}
                </p>
              </div>

              <div className="schedule-patient-section">
                <h4>Allergies</h4>

                {selectedAppointment.pet?.allergies?.length ? (
                  <div className="schedule-tags">
                    {selectedAppointment.pet.allergies.map((allergy) => (
                      <span key={allergy.id} className="schedule-allergy-tag">
                        {getAllergyName(allergy)}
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
                      <div
                      key={vaccination.id}
                      className="schedule-vaccination-card"
                    >
                        <strong>{getVaccinationName(vaccination)}</strong>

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
            </div>
          </div>
        )}
      </div>
    );
  };

export default SchedulePage;
