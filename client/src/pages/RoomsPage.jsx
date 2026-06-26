import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./RoomsPage.css";

const emptyForm = {
    name: "",
    description: "",
};

const RoomsPage = () => {
    const { user } = useAuth();

    const canManageRooms = user?.role === "ADMIN";

    const [rooms, setRooms] = useState([]);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [form, setForm] = useState(emptyForm);
    const [editingRoom, setEditingRoom] = useState(null);

    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const fetchRooms = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/rooms");
            setRooms(response.data.data || []);
        } catch (error) {
            setError(error.response?.data?.message || "Failed to fetch rooms");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRooms();
    }, []);

    const openCreateModal = () => {
        setEditingRoom(null);
        setForm(emptyForm);
        setError("");
        setSuccessMessage("");
        setShowModal(true);
    };

    const openEditModal = (room) => {
        setEditingRoom(room);
        setForm({
            name: room.name || "",
            description: room.description || "",
        });
        setError("");
        setSuccessMessage("");
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingRoom(null);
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

        if (!form.name.trim()) {
            setError("Room name is required");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccessMessage("");

            const payload = {
                name: form.name.trim(),
                description: form.description.trim(),
            };

            if (editingRoom) {
                await api.put(`/rooms/${editingRoom.id}`, payload);
                setSuccessMessage("Room updated successfully");
            } else {
                await api.post("/rooms", payload);
                setSuccessMessage("Room created successfully");
            }

            closeModal();
            await fetchRooms();
        } catch (error) {
            setError(error.response?.data?.message || "Failed to save room");
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (room) => {
        try {
            setError("");
            setSuccessMessage("");

            await api.patch(`/rooms/${room.id}/status`);

            setSuccessMessage(
                room.isActive
                    ? "Room deactivated successfully"
                    : "Room activated successfully"
            );

            await fetchRooms();
        } catch (error) {
            setError(error.response?.data?.message || "Failed to update room status");
        }
    };

    const activeRoomsCount = rooms.filter((room) => room.isActive).length;
    const inactiveRoomsCount = rooms.length - activeRoomsCount;

    const filteredRooms = rooms.filter((room) => {
        if (statusFilter === "ACTIVE") {
            return room.isActive;
        }

        if (statusFilter === "INACTIVE") {
            return !room.isActive;
        }

        return true;
    });

    if (loading) {
        return (
            <div className="rooms-page">
                <div className="page-card">
                    <h1>Rooms</h1>
                    <p>Loading rooms...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="rooms-page">
            <div className="page-card rooms-top-card">
                <div>
                    <h1>Clinic Rooms</h1>
                    <p>
                        Manage clinic cabinets used for appointments, confirmations and
                        schedule planning.
                    </p>
                </div>

                <div className="rooms-top-actions">
                    <button
                        type="button"
                        onClick={fetchRooms}
                        className="secondary-room-button"
                    >
                        Refresh
                    </button>

                    {canManageRooms && (
                        <button type="button" onClick={openCreateModal}>
                            Create Room
                        </button>
                    )}
                </div>
            </div>

            {error && <p className="alert alert-error">{error}</p>}
            {successMessage && <p className="alert alert-success">{successMessage}</p>}

            {/* <div className="rooms-stats-grid">
                <div className="rooms-stat-card">
                    <span>Total Rooms</span>
                    <strong>{rooms.length}</strong>
                </div>

                <div className="rooms-stat-card">
                    <span>Active</span>
                    <strong className="success-text">{activeRoomsCount}</strong>
                </div>

                <div className="rooms-stat-card">
                    <span>Inactive</span>
                    <strong className="danger-text">{inactiveRoomsCount}</strong>
                </div>
            </div> */}

            <div className="page-card rooms-list-card">
                <div className="rooms-list-header">
                    <div>
                        <h2>All Rooms</h2>
                        <p>Filter clinic rooms by current status.</p>
                    </div>
                </div>

                <div className="room-status-tabs">
                    <button
                        type="button"
                        className={statusFilter === "ALL" ? "active" : ""}
                        onClick={() => setStatusFilter("ALL")}
                    >
                        All <span>{rooms.length}</span>
                    </button>

                    <button
                        type="button"
                        className={statusFilter === "ACTIVE" ? "active" : ""}
                        onClick={() => setStatusFilter("ACTIVE")}
                    >
                        Active <span>{activeRoomsCount}</span>
                    </button>

                    <button
                        type="button"
                        className={statusFilter === "INACTIVE" ? "active" : ""}
                        onClick={() => setStatusFilter("INACTIVE")}
                    >
                        Inactive <span>{inactiveRoomsCount}</span>
                    </button>
                </div>

                {filteredRooms.length === 0 ? (
                    <div className="rooms-empty-state">
                        <h3>No rooms found</h3>
                        <p>
                            {statusFilter === "ACTIVE"
                                ? "No active rooms found."
                                : statusFilter === "INACTIVE"
                                    ? "No inactive rooms found."
                                    : "Create the first clinic room."}
                        </p>
                    </div>
                ) : (
                    <div className="rooms-grid">
                        {filteredRooms.map((room) => (
                            <div
                                key={room.id}
                                className={`room-card ${!room.isActive ? "inactive" : ""}`}
                            >
                                <div className="room-card-header">
                                    <div className="room-icon">
                                        {room.name?.charAt(0)?.toUpperCase() || "R"}
                                    </div>

                                    <div>
                                        <h3>{room.name}</h3>

                                        <span
                                            className={`room-status ${room.isActive ? "active" : "inactive"
                                                }`}
                                        >
                                            {room.isActive ? "Active" : "Inactive"}
                                        </span>
                                    </div>
                                </div>

                                <div className="room-meta room-meta-single">
                                    <div>
                                        <span>Description</span>
                                        <strong>{room.description || "No description added."}</strong>
                                    </div>
                                </div>

                                {!room.isActive && (
                                    <p className="room-warning">
                                        This room cannot be selected for new appointments.
                                    </p>
                                )}

                                {canManageRooms && (
                                    <div className="room-actions">
                                        <button type="button" onClick={() => openEditModal(room)}>
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className={room.isActive ? "danger-action" : "success-action"}
                                            onClick={() => handleToggleStatus(room)}
                                        >
                                            {room.isActive ? "Deactivate" : "Activate"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showModal && (
                <div className="room-modal-overlay" onClick={closeModal}>
                    <div
                        className="room-modal-card"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="room-modal-header">
                            <div>
                                <h2>{editingRoom ? "Edit Room" : "Create Room"}</h2>
                                <p>Rooms are used when confirming and scheduling appointments.</p>
                            </div>

                            <button type="button" onClick={closeModal}>
                                ×
                            </button>
                        </div>
                        <div className="form-group">
                            <label>Room Name</label>
                            <input
                                type="text"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="Cabinet 1"
                                required
                            />
                        </div>
                        <form className="room-form" onSubmit={handleSubmit}>
                            <div className="form-group">

                                <label>Description</label>
                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    placeholder="General examination room, surgery room, vaccination room..."
                                />
                            </div>

                            <div className="room-modal-actions">
                                <button type="submit" disabled={saving}>
                                    {saving
                                        ? "Saving..."
                                        : editingRoom
                                            ? "Save Changes"
                                            : "Create Room"}
                                </button>

                                <button
                                    type="button"
                                    className="secondary-room-button"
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

export default RoomsPage;