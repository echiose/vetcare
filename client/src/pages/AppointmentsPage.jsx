import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./AppointmentsPage.css";

const initialFormData = {
  petId: "",
  doctorId: "",
  roomId: "",
  serviceId: "",
  appointmentDate: "",
  startTime: "",
  reason: "",
};

const statusTabs = [
  { label: "All", value: "ALL" },
  { label: "Requested", value: "REQUESTED" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const AppointmentsPage = () => {
  const { user } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const statusFromUrl = searchParams.get("status")?.toUpperCase();
  const actionFromUrl = searchParams.get("action");
  const shouldOpenCreateForm = actionFromUrl === "create";
  const createRouteActionHandledRef = useRef(false);

  const [appointments, setAppointments] = useState([]);
  const [pets, setPets] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [services, setServices] = useState([]);
  const [freeSlots, setFreeSlots] = useState([]);
  const [alternativeSlots, setAlternativeSlots] = useState([]);

  const [formData, setFormData] = useState(initialFormData);
  const [filterDate, setFilterDate] = useState("");
  const [timeScopeFilter, setTimeScopeFilter] = useState("ALL");
  const [filterDoctorId, setFilterDoctorId] = useState("");
  const [filterServiceId, setFilterServiceId] = useState("");
  const [filterRoomId, setFilterRoomId] = useState("");

  const [statusFilter, setStatusFilter] = useState(() => {
    const isValidStatus = statusTabs.some((tab) => tab.value === statusFromUrl);

    return isValidStatus ? statusFromUrl : "ALL";
  });

  const [showCreateForm, setShowCreateForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [checkingSlots, setCheckingSlots] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [cancelModalAppointment, setCancelModalAppointment] = useState(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [rescheduleAppointment, setRescheduleAppointment] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({
    doctorId: "",
    roomId: "",
    serviceId: "",
    startTime: "",
    reason: "",
  });
  const [rescheduling, setRescheduling] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");

  const canCreateAppointment = ["ADMIN", "RECEPTION", "CLIENT"].includes(
    user?.role
  );

  const canConfirmAppointments = ["ADMIN", "RECEPTION"].includes(user?.role);

  const canCancelAppointments = ["ADMIN", "RECEPTION", "CLIENT"].includes(
    user?.role
  );

  const canRescheduleAppointments = ["ADMIN", "RECEPTION"].includes(user?.role);

  const canRescheduleThisAppointment = (appointment) => {
    return (
      canRescheduleAppointments &&
      appointment.status !== "CANCELLED" &&
      appointment.status !== "COMPLETED"
    );
  };

  const canCancelThisAppointment = (appointment) => {
    return (
      canCancelAppointments &&
      appointment.status !== "CANCELLED" &&
      appointment.status !== "COMPLETED"
    );
  };

  const activeDoctors = doctors.filter((doctor) => {
    return doctor.user?.isActive === true;
  });

  const activeRooms = rooms.filter((room) => {
    return room.isActive === true;
  });

  const activeServices = services.filter((service) => {
    return service.isActive === true;
  });

  const needsRoomForCreate = ["ADMIN", "RECEPTION"].includes(user?.role);
  const allowsAnyDoctorForCreate = user?.role === "CLIENT";

  const [confirmRoomByAppointment, setConfirmRoomByAppointment] = useState({});

  const handleOpenCreateModal = useCallback(() => {
    setError("");
    setSuccessMessage("");
    setAlternativeSlots([]);
    setFreeSlots([]);
    setFormData(initialFormData);
    setShowCreateForm(true);
  }, []);

  const fetchAppointments = async (dateValue = filterDate) => {
    const query = dateValue ? `?date=${dateValue}` : "";
    const response = await api.get(`/appointments${query}`);

    setAppointments(response.data.data);
  };

  const fetchSelectData = async () => {
    const [petsResponse, doctorsResponse, roomsResponse, servicesResponse] =
      await Promise.all([
        api.get("/pets"),
        api.get("/doctors"),
        api.get("/rooms"),
        api.get("/clinic-services"),
      ]);

    setPets(petsResponse.data.data);
    setDoctors(doctorsResponse.data.data);
    setRooms(roomsResponse.data.data);
    setServices(servicesResponse.data.data);
  };

  const fetchPageData = async () => {
    try {
      setLoading(true);
      setError("");

      await fetchAppointments();

      await fetchSelectData();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch appointments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPageData();
  }, [user?.role]);

  useEffect(() => {
    const isValidStatus = statusTabs.some((tab) => tab.value === statusFromUrl);

    if (isValidStatus) {
      setStatusFilter(statusFromUrl);
    }
  }, [statusFromUrl]);

  useEffect(() => {
    if (!shouldOpenCreateForm) {
      createRouteActionHandledRef.current = false;
      return;
    }

    if (
      !loading &&
      canCreateAppointment &&
      !showCreateForm &&
      !createRouteActionHandledRef.current
    ) {
      createRouteActionHandledRef.current = true;
      handleOpenCreateModal();
    }
  }, [
    canCreateAppointment,
    handleOpenCreateModal,
    loading,
    shouldOpenCreateForm,
    showCreateForm,
  ]);

  const fetchFreeSlots = async (nextFormData = formData) => {
    if (
      !nextFormData.serviceId ||
      !nextFormData.appointmentDate ||
      (!allowsAnyDoctorForCreate && !nextFormData.doctorId) ||
      (needsRoomForCreate && !nextFormData.roomId)
    ) {
      setFreeSlots([]);
      return;
    }

    try {
      setCheckingSlots(true);
      setError("");

      if (allowsAnyDoctorForCreate && !nextFormData.doctorId) {
        const slotResponses = await Promise.all(
          activeDoctors.map(async (doctor) => {
            const response = await api.get(
              `/appointments/free-slots?doctorId=${doctor.id}&serviceId=${nextFormData.serviceId}&date=${nextFormData.appointmentDate}`
            );

            return (response.data.data || []).map((slot) => ({
              ...slot,
              doctorId: doctor.id,
              doctorName: doctor.user?.name || "Unknown doctor",
            }));
          })
        );

        const slotsByStartTime = new Map();

        slotResponses.flat().forEach((slot) => {
          if (!slotsByStartTime.has(slot.startTime)) {
            slotsByStartTime.set(slot.startTime, slot);
          }
        });

        const mergedSlots = Array.from(slotsByStartTime.values()).sort(
          (a, b) => new Date(a.startTime) - new Date(b.startTime)
        );

        setFreeSlots(mergedSlots);

        if (mergedSlots.length === 0) {
          setFormData((prev) => ({
            ...prev,
            startTime: "",
          }));
        }

        return;
      }

      let query = `/appointments/free-slots?doctorId=${nextFormData.doctorId}&serviceId=${nextFormData.serviceId}&date=${nextFormData.appointmentDate}`;

      if (needsRoomForCreate && nextFormData.roomId) {
        query += `&roomId=${nextFormData.roomId}`;
      }

      const response = await api.get(query);

      setFreeSlots(response.data.data);

      if (response.data.data.length === 0) {
        setFormData((prev) => ({
          ...prev,
          startTime: "",
        }));
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch free slots");
      setFreeSlots([]);
    } finally {
      setCheckingSlots(false);
    }
  };

  const handleChange = async (event) => {
    const { name, value } = event.target;

    const nextFormData = {
      ...formData,
      [name]: value,
    };

    if (
      name === "doctorId" ||
      name === "roomId" ||
      name === "serviceId" ||
      name === "appointmentDate"
    ) {
      nextFormData.startTime = "";
      setAlternativeSlots([]);
    }

    if (name === "startTime") {
      const selectedSlot = freeSlots.find((slot) => slot.startTime === value);

      if (selectedSlot?.doctorId && allowsAnyDoctorForCreate) {
        nextFormData.doctorId = selectedSlot.doctorId;
      }
    }

    setFormData(nextFormData);

    if (
      name === "doctorId" ||
      name === "roomId" ||
      name === "serviceId" ||
      name === "appointmentDate"
    ) {
      await fetchFreeSlots(nextFormData);
    }
  };

  const handleFilterSubmit = async (event) => {
    event.preventDefault();

    try {
      setError("");
      await fetchAppointments(filterDate);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to filter appointments");
    }
  };
  const handleResetFilter = async () => {
    try {
      setError("");
      setFilterDate("");
      setTimeScopeFilter("ALL");
      setFilterDoctorId("");
      setFilterServiceId("");
      setFilterRoomId("");
      setSearchQuery("");
      setStatusFilter("ALL");
      setSearchParams({});
      await fetchAppointments("");
    } catch (error) {
      setError(error.response?.data?.message || "Failed to reset filter");
    }
  };

  const handleCloseCreateModal = () => {
    createRouteActionHandledRef.current = true;
    setShowCreateForm(false);
    setFormData(initialFormData);
    setFreeSlots([]);
    setAlternativeSlots([]);
    if (searchParams.get("action") === "create") {
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete("action");
      setSearchParams(nextSearchParams, { replace: true });
    }
  };

  const handleCreateAppointment = async (event) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");
    setAlternativeSlots([]);
    setCreating(true);

    try {
      if (!formData.startTime) {
        setError("Please select a free time slot");
        return;
      }

      if (new Date(formData.startTime) <= new Date()) {
        setError("Appointment start time must be in the future");
        return;
      }

      const payload = {
        petId: formData.petId,
        doctorId: formData.doctorId,
        serviceId: formData.serviceId,
        startTime: formData.startTime,
        reason: formData.reason,
      };

      if (needsRoomForCreate) {
        payload.roomId = formData.roomId;
      }

      await api.post("/appointments", payload);

      setSuccessMessage("Appointment created successfully");
      handleCloseCreateModal();

      await fetchAppointments();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to create appointment");
      setAlternativeSlots(error.response?.data?.alternativeSlots || []);
    } finally {
      setCreating(false);
    }
  };

  const handleUseSlot = (slot) => {
    setFormData((prev) => ({
      ...prev,
      doctorId: slot.doctorId || prev.doctorId,
      startTime: slot.startTime,
    }));
  };

  const openCancelModal = (appointment) => {
    setError("");
    setSuccessMessage("");
    setCancelModalAppointment(appointment);
    setCancellationReason("");
  };

  const closeCancelModal = () => {
    setCancelModalAppointment(null);
    setCancellationReason("");
  };

  const openRescheduleModal = (appointment) => {
    setError("");
    setSuccessMessage("");
    setRescheduleAppointment(appointment);

    setRescheduleForm({
      doctorId: appointment.doctorId || appointment.doctor?.id || "",
      roomId: appointment.roomId || appointment.room?.id || "",
      serviceId: appointment.serviceId || appointment.service?.id || "",
      startTime: formatDateTimeLocalInput(appointment.startTime),
      reason: appointment.reason || "",
    });
  };

  const closeRescheduleModal = () => {
    setRescheduleAppointment(null);
    setRescheduleForm({
      doctorId: "",
      roomId: "",
      serviceId: "",
      startTime: "",
      reason: "",
    });
  };

  const handleRescheduleChange = (event) => {
    const { name, value } = event.target;

    setRescheduleForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleRescheduleAppointment = async (event) => {
    event.preventDefault();

    if (!rescheduleAppointment?.id) return;

    if (
      !rescheduleForm.doctorId ||
      !rescheduleForm.roomId ||
      !rescheduleForm.serviceId ||
      !rescheduleForm.startTime
    ) {
      setError("Doctor, room, service and start time are required");
      return;
    }

    if (new Date(rescheduleForm.startTime) <= new Date()) {
      setError("Appointment start time must be in the future");
      return;
    }

    try {
      setRescheduling(true);
      setError("");
      setSuccessMessage("");

      await api.put(`/appointments/${rescheduleAppointment.id}`, {
        petId: rescheduleAppointment.petId || rescheduleAppointment.pet?.id,
        doctorId: rescheduleForm.doctorId,
        roomId: rescheduleForm.roomId,
        serviceId: rescheduleForm.serviceId,
        startTime: new Date(rescheduleForm.startTime).toISOString(),
        reason: rescheduleForm.reason,
      });

      setSuccessMessage("Appointment rescheduled successfully");
      closeRescheduleModal();

      await fetchAppointments();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to reschedule appointment");
      setAlternativeSlots(error.response?.data?.alternativeSlots || []);
    } finally {
      setRescheduling(false);
    }
  };

  const handleCancelAppointment = async (event) => {
    event.preventDefault();

    if (!cancelModalAppointment?.id) return;

    if (!cancellationReason.trim()) {
      setError("Please enter a cancellation reason");
      return;
    }

    try {
      setCancelling(true);
      setError("");
      setSuccessMessage("");

      await api.delete(`/appointments/${cancelModalAppointment.id}`, {
        data: {
          cancellationReason: cancellationReason.trim(),
        },
      });

      setSuccessMessage("Appointment cancelled successfully");
      closeCancelModal();

      await fetchAppointments();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to cancel appointment");
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmAppointment = async (appointmentId) => {
    const selectedRoomId = confirmRoomByAppointment[appointmentId];

    if (!selectedRoomId) {
      setError("Please select a room before confirming appointment");
      return;
    }

    try {
      setUpdatingStatus(true);
      setError("");
      setSuccessMessage("");

      await api.patch(`/appointments/${appointmentId}/status`, {
        status: "CONFIRMED",
        roomId: selectedRoomId,
      });

      setSuccessMessage("Appointment confirmed successfully");

      setConfirmRoomByAppointment((prev) => ({
        ...prev,
        [appointmentId]: "",
      }));

      await fetchAppointments();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to confirm appointment");
    } finally {
      setUpdatingStatus(false);
    }
  };
  const handleCompleteAppointment = async (appointmentId) => {
    try {
      setError("");
      setSuccessMessage("");

      await api.patch(`/appointments/${appointmentId}/status`, {
        status: "COMPLETED",
      });

      setSuccessMessage("Appointment marked as completed");

      await fetchAppointments();
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to complete appointment"
      );
    }
  };
  const getDoctorName = (appointment) => {
    return appointment.doctor?.user?.name || "-";
  };

  const getOwnerName = (appointment) => {
    return appointment.owner?.user?.name || "-";
  };

  const getPetOptionLabel = (pet) => {
    const ownerName = pet.owner?.user?.name || "Unknown owner";
    const ownerEmail = pet.owner?.user?.email || "no email";

    if (user?.role === "CLIENT") {
      return `${pet.name} — ${pet.species}`;
    }

    return `${pet.name} — ${pet.species} — ${ownerName} (${ownerEmail})`;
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

  const formatDateTimeLocalInput = (value) => {
    if (!value) return "";

    const date = new Date(value);
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - offset * 60 * 1000);

    return localDate.toISOString().slice(0, 16);
  };

  const getDateInputValue = (value) => {
    if (!value) return "";

    const date = new Date(value);
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - offset * 60 * 1000);

    return localDate.toISOString().slice(0, 10);
  };

  const minAppointmentDate = getDateInputValue(new Date());
  const minAppointmentDateTime = formatDateTimeLocalInput(new Date());

  const getSelectedPetName = () => {
    return pets.find((pet) => pet.id === formData.petId)?.name || "Not selected";
  };

  const getSelectedDoctorName = () => {
    if (allowsAnyDoctorForCreate && !formData.doctorId) {
      return "Any available doctor";
    }

    return (
      doctors.find((doctor) => doctor.id === formData.doctorId)?.user?.name ||
      "Not selected"
    );
  };

  const getSelectedServiceName = () => {
    return (
      services.find((service) => service.id === formData.serviceId)?.name ||
      "Not selected"
    );
  };

  const getSelectedRoomName = () => {
    if (!needsRoomForCreate) return "Assigned by clinic";

    return rooms.find((room) => room.id === formData.roomId)?.name || "Not selected";
  };

  const getBookingStepClass = (isComplete) => {
    return isComplete ? "complete" : "";
  };

  const filteredAppointments = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    const now = new Date();
    const todayInput = getDateInputValue(now);

    return [...appointments]
      .filter((appointment) => {
        if (statusFilter === "ALL") return true;
        return appointment.status === statusFilter;
      })
      .filter((appointment) => {
        if (timeScopeFilter === "ALL") return true;

        const appointmentDate = new Date(appointment.startTime);
        const appointmentInput = getDateInputValue(appointment.startTime);

        if (timeScopeFilter === "TODAY") {
          return appointmentInput === todayInput;
        }

        if (timeScopeFilter === "UPCOMING") {
          return appointmentDate >= now && appointment.status !== "CANCELLED";
        }

        if (timeScopeFilter === "PAST") {
          return appointmentDate < now;
        }

        return true;
      })
      .filter((appointment) => {
        if (!filterDoctorId) return true;
        return appointment.doctor?.id === filterDoctorId;
      })
      .filter((appointment) => {
        if (!filterServiceId) return true;
        return appointment.service?.id === filterServiceId;
      })
      .filter((appointment) => {
        if (!filterRoomId) return true;
        return appointment.room?.id === filterRoomId;
      })
      .filter((appointment) => {
        if (!normalizedSearch) return true;

        const petName = appointment.pet?.name?.toLowerCase() || "";
        const ownerName = getOwnerName(appointment).toLowerCase();

        if (user?.role === "CLIENT") {
          return petName.includes(normalizedSearch);
        }

        return (
          petName.includes(normalizedSearch) ||
          ownerName.includes(normalizedSearch)
        );
      })
      .sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
  }, [
    appointments,
    filterDoctorId,
    filterRoomId,
    filterServiceId,
    searchQuery,
    statusFilter,
    timeScopeFilter,
    user?.role,
  ]);

  const getStatusCount = (status) => {
    if (status === "ALL") return appointments.length;

    return appointments.filter((appointment) => appointment.status === status)
      .length;
  };

  const getAppointmentSubtitle = () => {
    if (user?.role === "CLIENT") {
      return "View your appointment requests, confirmed visits and cancelled appointments.";
    }

    if (user?.role === "DOCTOR") {
      return "View appointments assigned to you and track patient visits.";
    }

    return "View, create and manage appointments. The system checks doctor and room availability and prevents double booking.";
  };

  if (loading) {
    return (
      <div className="page-card">
        <h1>Appointments</h1>
        <p>Loading appointments...</p>
      </div>
    );
  }

  return (
    <div className="appointments-page">
      <div className="page-card appointments-top-card">
        <div>
          <h1>
            {user?.role === "CLIENT"
              ? "My Appointments"
              : "Appointments / Calendar"}
          </h1>
          <p>{getAppointmentSubtitle()}</p>
        </div>

        {canCreateAppointment && (
          <button
            type="button"
            className="create-appointment-toggle"
            onClick={handleOpenCreateModal}
          >
            Create Appointment
          </button>
        )}
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      <div className="appointments-content">
        <div className="page-card appointments-list-card">
          <div className="appointments-header">
            <div className="appointments-list-title">
              <h2>Appointments List</h2>
              <p>Filter appointments by status or by date.</p>

              <div className="appointment-quick-filters">
                {[
                  { label: "All", value: "ALL" },
                  { label: "Today", value: "TODAY" },
                  { label: "Upcoming", value: "UPCOMING" },
                  { label: "Past", value: "PAST" },
                ].map((filter) => (
                  <button
                    type="button"
                    key={filter.value}
                    className={timeScopeFilter === filter.value ? "active" : ""}
                    onClick={() => setTimeScopeFilter(filter.value)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleFilterSubmit} className="filter-form">
              <input
                type="text"
                className="appointments-search-input"
                placeholder={
                  user?.role === "CLIENT"
                    ? "Search by pet name..."
                    : "Search by pet or client name..."
                }
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />

              <input
                type="date"
                className="appointments-filter-date"
                value={filterDate}
                onChange={(event) => setFilterDate(event.target.value)}
              />

              {user?.role !== "CLIENT" && (
                <select
                  className="appointments-filter-doctor"
                  value={filterDoctorId}
                  onChange={(event) => setFilterDoctorId(event.target.value)}
                >
                  <option value="">All doctors</option>

                  {activeDoctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.user?.name || "Unknown doctor"}
                    </option>
                  ))}
                </select>
              )}

              <select
                className="appointments-filter-service"
                value={filterServiceId}
                onChange={(event) => setFilterServiceId(event.target.value)}
              >
                <option value="">All services</option>

                {activeServices.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                  </option>
                ))}
              </select>

              {user?.role !== "CLIENT" && (
                <select
                  className="appointments-filter-room"
                  value={filterRoomId}
                  onChange={(event) => setFilterRoomId(event.target.value)}
                >
                  <option value="">All rooms</option>

                  {activeRooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </select>
              )}

              <button type="submit" className="appointments-filter-submit">
                Filter
              </button>

              <button
                type="button"
                className="appointments-filter-reset"
                onClick={handleResetFilter}
              >
                Reset
              </button>
            </form>
          </div>

          <div className="appointment-tabs">
            {statusTabs.map((tab) => (
              <button
                type="button"
                key={tab.value}
                className={statusFilter === tab.value ? "active" : ""}
                onClick={() => {
                  setStatusFilter(tab.value);

                  if (tab.value === "ALL") {
                    setSearchParams({});
                  } else {
                    setSearchParams({ status: tab.value });
                  }
                }}
              >
                {tab.label}
                <span>{getStatusCount(tab.value)}</span>
              </button>
            ))}
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="appointments-empty-state">
              <h3>No appointments found</h3>
              <p>No appointments match the selected filters.</p>
            </div>
          ) : (
            <div className="appointments-cards-list">
              {filteredAppointments.map((appointment) => (
                <div key={appointment.id} className="appointment-card">
                  <div className="appointment-card-left">
                    <div className="appointment-pet-avatar">
                      {appointment.pet?.name?.charAt(0)?.toUpperCase() || "P"}
                    </div>

                    <div>
                      <h3>{appointment.pet?.name || "Unknown pet"}</h3>
                      <p>{appointment.service?.name || "No service"}</p>

                      <span
                        className={`appointment-status ${appointment.status.toLowerCase()}`}
                      >
                        {appointment.status}
                      </span>
                    </div>
                  </div>

                  <div className="appointment-card-details">
                    {user?.role !== "CLIENT" && (
                      <div>
                        <span>Owner</span>
                        <strong>{getOwnerName(appointment)}</strong>
                      </div>
                    )}

                    <div>
                      <span>Doctor</span>
                      <strong>{getDoctorName(appointment)}</strong>
                    </div>

                    <div>
                      <span>Date</span>
                      <strong>{formatDate(appointment.startTime)}</strong>
                    </div>

                    <div>
                      <span>Time</span>
                      <strong>
                        {formatTime(appointment.startTime)} -{" "}
                        {formatTime(appointment.endTime)}
                      </strong>
                    </div>

                    <div>
                      <span>Room</span>
                      <strong>{appointment.room?.name || "-"}</strong>
                    </div>

                    <div>
                      <span>
                        {appointment.status === "CANCELLED"
                          ? "Cancellation Reason"
                          : "Reason"}
                      </span>

                      <strong>
                        {appointment.status === "CANCELLED"
                          ? appointment.cancellationReason || "-"
                          : appointment.reason || "-"}
                      </strong>
                    </div>
                  </div>

                  <div className="appointment-card-actions">
                    {canConfirmAppointments &&
                      appointment.status === "REQUESTED" && (
                        <div className="confirm-box">
                          <select
                            className="confirm-room-select"
                            value={confirmRoomByAppointment[appointment.id] || ""}
                            onChange={(event) =>
                              setConfirmRoomByAppointment((prev) => ({
                                ...prev,
                                [appointment.id]: event.target.value,
                              }))
                            }
                          >
                            <option value="">Select room</option>

                            {activeRooms.map((room) => (
                              <option key={room.id} value={room.id}>
                                {room.name}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            className="success-small-button"
                            disabled={updatingStatus}
                            onClick={() => handleConfirmAppointment(appointment.id)}
                          >
                            Confirm
                          </button>
                        </div>
                      )}

                    {canCancelThisAppointment(appointment) && (
                      <button
                        type="button"
                        className="danger-small-button"
                        onClick={() => openCancelModal(appointment)}
                      >
                        Cancel
                      </button>
                    )}
                    {user?.role === "DOCTOR" && appointment.status === "CONFIRMED" && (
                      <button
                        type="button"
                        className="complete-appointment-button"
                        onClick={() => handleCompleteAppointment(appointment.id)}
                      >
                        Complete
                      </button>
                    )}
                    {canRescheduleThisAppointment(appointment) && (
                      <button
                        type="button"
                        className="reschedule-small-button"
                        onClick={() => openRescheduleModal(appointment)}
                      >
                        Reschedule
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {canCreateAppointment && showCreateForm && (
        <div className="appointment-modal-overlay" onClick={handleCloseCreateModal}>
          <div
            className="appointment-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="appointment-modal-header">
              <div>
                <h2>Create Appointment</h2>
                <p>Select pet, doctor, service, date and one available time.</p>
              </div>

              <button
                type="button"
                className="appointment-modal-close"
                onClick={handleCloseCreateModal}
              >
                ×
              </button>
            </div>

            {error && <p className="alert alert-error">{error}</p>}

            <div className="appointment-booking-steps">
              <div className={getBookingStepClass(Boolean(formData.petId))}>
                <span>1</span>
                <strong>Pet</strong>
              </div>

              <div className={getBookingStepClass(Boolean(formData.serviceId))}>
                <span>2</span>
                <strong>Service</strong>
              </div>

              <div className={getBookingStepClass(Boolean(formData.doctorId))}>
                <span>3</span>
                <strong>Doctor</strong>
              </div>

              <div
                className={getBookingStepClass(
                  Boolean(formData.appointmentDate && formData.startTime)
                )}
              >
                <span>4</span>
                <strong>Time</strong>
              </div>
            </div>

            <form onSubmit={handleCreateAppointment} className="appointment-form">
              <div className="form-group">
                <label>Pet</label>
                <select
                  name="petId"
                  value={formData.petId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select pet</option>

                  {pets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {getPetOptionLabel(pet)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Service</label>
                <select
                  name="serviceId"
                  value={formData.serviceId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select service</option>

                  {activeServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} — {service.durationMinutes} min
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>{allowsAnyDoctorForCreate ? "Doctor Preference" : "Doctor"}</label>
                <select
                  name="doctorId"
                  value={formData.doctorId}
                  onChange={handleChange}
                  required={!allowsAnyDoctorForCreate}
                >
                  <option value="">
                    {allowsAnyDoctorForCreate
                      ? "Any available doctor"
                      : "Select doctor"}
                  </option>

                  {activeDoctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.user.name}
                      {doctor.specialization
                        ? ` — ${doctor.specialization}`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              {needsRoomForCreate && (
                <div className="form-group">
                  <label>Room</label>
                  <select
                    name="roomId"
                    value={formData.roomId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select room</option>

                    {activeRooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {user?.role === "CLIENT" && (
                <p className="form-hint">
                  Choose a specific doctor or leave any available doctor selected.
                  The room will be assigned by the clinic when your appointment is
                  confirmed.
                </p>
              )}



              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  name="appointmentDate"
                  value={formData.appointmentDate}
                  onChange={handleChange}
                  min={minAppointmentDate}
                  required
                />
              </div>

              <div className="form-group">
                <label>Free Time</label>
                <select
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleChange}
                  required
                  disabled={checkingSlots || freeSlots.length === 0}
                >
                  <option value="">
                    {checkingSlots
                      ? "Loading free slots..."
                      : freeSlots.length === 0
                        ? "No free slots"
                        : "Select free time"}
                  </option>

                  {freeSlots.map((slot) => (
                    <option
                      key={`${slot.doctorId || formData.doctorId}-${slot.startTime}`}
                      value={slot.startTime}
                    >
                      {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                      {slot.doctorName ? ` - ${slot.doctorName}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Reason</label>
                <textarea
                  name="reason"
                  value={formData.reason}
                  onChange={handleChange}
                  placeholder="Reason for visit"
                />
              </div>

              <div className="appointment-booking-summary">
                <h3>Booking Summary</h3>

                <div>
                  <span>Pet</span>
                  <strong>{getSelectedPetName()}</strong>
                </div>

                <div>
                  <span>Service</span>
                  <strong>{getSelectedServiceName()}</strong>
                </div>

                <div>
                  <span>Doctor</span>
                  <strong>{getSelectedDoctorName()}</strong>
                </div>

                <div>
                  <span>Room</span>
                  <strong>{getSelectedRoomName()}</strong>
                </div>

                <div>
                  <span>Date</span>
                  <strong>{formData.appointmentDate || "Not selected"}</strong>
                </div>

                <div>
                  <span>Time</span>
                  <strong>
                    {formData.startTime ? formatTime(formData.startTime) : "Not selected"}
                  </strong>
                </div>
              </div>

              <div className="appointment-modal-actions">
                <button type="submit" disabled={creating}>
                  {creating ? "Creating..." : "Create Appointment"}
                </button>
              </div>
            </form>

            {alternativeSlots.length > 0 && (
              <div className="alternative-slots">
                <h3>Alternative Slots</h3>

                {alternativeSlots.map((slot) => (
                  <button
                    key={slot.startTime}
                    type="button"
                    className="slot-button"
                    onClick={() => handleUseSlot(slot)}
                  >
                    {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {rescheduleAppointment && (
        <div className="appointment-modal-overlay" onClick={closeRescheduleModal}>
          <div
            className="appointment-cancel-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="appointment-modal-header">
              <div>
                <h2>Reschedule Appointment</h2>
                <p>Change doctor, room, service or appointment time.</p>
              </div>

              <button
                type="button"
                className="appointment-modal-close"
                onClick={closeRescheduleModal}
              >
                ×
              </button>
            </div>

            <div className="cancel-appointment-summary">
              <strong>{rescheduleAppointment.pet?.name || "Unknown pet"}</strong>
              <span>{rescheduleAppointment.service?.name || "No service"}</span>
              <small>{formatDateTime(rescheduleAppointment.startTime)}</small>
            </div>

            <form
              onSubmit={handleRescheduleAppointment}
              className="cancel-reason-form"
            >
              <div className="form-group">
                <label>Doctor</label>
                <select
                  name="doctorId"
                  value={rescheduleForm.doctorId}
                  onChange={handleRescheduleChange}
                  required
                >
                  <option value="">Select doctor</option>

                  {activeDoctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.user?.name || "Unknown doctor"}
                      {doctor.specialization ? ` — ${doctor.specialization}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Room</label>
                <select
                  name="roomId"
                  value={rescheduleForm.roomId}
                  onChange={handleRescheduleChange}
                  required
                >
                  <option value="">Select room</option>

                  {activeRooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Service</label>
                <select
                  name="serviceId"
                  value={rescheduleForm.serviceId}
                  onChange={handleRescheduleChange}
                  required
                >
                  <option value="">Select service</option>

                  {activeServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} — {service.durationMinutes} min
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>New Date & Time</label>
                <input
                  type="datetime-local"
                  name="startTime"
                  value={rescheduleForm.startTime}
                  onChange={handleRescheduleChange}
                  min={minAppointmentDateTime}
                  required
                />
              </div>

              <div className="form-group">
                <label>Reason</label>
                <textarea
                  name="reason"
                  value={rescheduleForm.reason}
                  onChange={handleRescheduleChange}
                  placeholder="Reason for visit"
                />
              </div>

              <div className="cancel-modal-actions">
                <button
                  type="submit"
                  className="reschedule-small-button"
                  disabled={rescheduling}
                >
                  {rescheduling ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeRescheduleModal}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {cancelModalAppointment && (
        <div className="appointment-modal-overlay" onClick={closeCancelModal}>
          <div
            className="appointment-cancel-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="appointment-modal-header">
              <div>
                <h2>Cancel Appointment</h2>
                <p>Please enter the reason for cancelling this appointment.</p>
              </div>

              <button
                type="button"
                className="appointment-modal-close"
                onClick={closeCancelModal}
              >
                ×
              </button>
            </div>

            <div className="cancel-appointment-summary">
              <strong>{cancelModalAppointment.pet?.name || "Unknown pet"}</strong>
              <span>{cancelModalAppointment.service?.name || "No service"}</span>
              <small>{formatDateTime(cancelModalAppointment.startTime)}</small>
            </div>

            <form onSubmit={handleCancelAppointment} className="cancel-reason-form">
              <div className="form-group">
                <label>Cancellation Reason</label>
                <textarea
                  value={cancellationReason}
                  onChange={(event) => setCancellationReason(event.target.value)}
                  placeholder="Example: Client requested cancellation, schedule conflict, owner cannot attend..."
                  required
                />
              </div>

              <div className="cancel-modal-actions">
                <button
                  type="submit"
                  className="danger-small-button"
                  disabled={cancelling}
                >
                  {cancelling ? "Cancelling..." : "Cancel Appointment"}
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeCancelModal}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsPage;
