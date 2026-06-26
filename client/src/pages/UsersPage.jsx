import { useEffect, useState } from "react";
import api from "../api/axios";
import "./UsersPage.css";

const initialFormData = {
  name: "",
  email: "",
  password: "",
  phone: "",
  role: "CLIENT",
  address: "",
  specialization: "",
  description: "",
};

const getInitialFormData = (userGroup) => ({
  ...initialFormData,
  role: userGroup === "STAFF" ? "DOCTOR" : "CLIENT",
});

const UsersPage = ({ userGroup }) => {
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState(() =>
    getInitialFormData(userGroup)
  );

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/users");
      setUsers(response.data.data || []);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    setFormData(getInitialFormData(userGroup));
  }, [userGroup]);

  const visibleUsers = users.filter((currentUser) => {
    if (userGroup === "CLIENTS") {
      return currentUser.role === "CLIENT";
    }

    if (userGroup === "STAFF") {
      return ["ADMIN", "RECEPTION", "DOCTOR"].includes(currentUser.role);
    }

    return true;
  });

  const pageTitle =
    userGroup === "CLIENTS"
      ? "Clients"
      : userGroup === "STAFF"
        ? "Staff Members"
        : "Users";

  const pageDescription =
    userGroup === "CLIENTS"
      ? "View and manage clinic clients and their owner profiles."
      : userGroup === "STAFF"
        ? "View and manage administrators, doctors and reception staff."
        : "Create and manage system users: administrators, doctors, reception staff and clients.";

  const createButtonLabel =
    userGroup === "CLIENTS"
      ? "Create Client"
      : userGroup === "STAFF"
        ? "Create Staff Member"
        : "Create User";

  const listTitle =
    userGroup === "CLIENTS"
      ? "Clients List"
      : userGroup === "STAFF"
        ? "Staff Members List"
        : "Users List";

  const openCreateModal = () => {
    setError("");
    setSuccessMessage("");
    setFormData(getInitialFormData(userGroup));
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setEditingUser(null);
    setFormData(getInitialFormData(userGroup));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");
    setCreating(true);

    try {
      try {
        const payload = {
          ...formData,
          role:
            userGroup === "CLIENTS"
              ? "CLIENT"
              : userGroup === "STAFF" && formData.role === "CLIENT"
                ? "DOCTOR"
                : formData.role,
        };

        if (!payload.password.trim()) {
          delete payload.password;
        }

        if (editingUser) {
          await api.put(`/users/${editingUser.id}`, payload);
          setSuccessMessage("User updated successfully");
        } else {
          await api.post("/users", payload);
          setSuccessMessage(`${createButtonLabel} created successfully`);
        }

        setFormData(getInitialFormData(userGroup));
        setEditingUser(null);
        setShowCreateModal(false);

        await fetchUsers();
      } catch (error) {
        setError(
          error.response?.data?.message ||
          (editingUser ? "Failed to update user" : "Failed to create user")
        );
      } finally {
        setCreating(false);
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to create user");
    } finally {
      setCreating(false);
    }
  };

  const getProfileInfo = (user) => {
    if (user.role === "DOCTOR") {
      return user.doctorProfile?.specialization || "No specialization";
    }

    if (user.role === "CLIENT") {
      return user.ownerProfile?.address || "No address";
    }

    return "-";
  };
  const openEditModal = (selectedUser) => {
    setError("");
    setSuccessMessage("");
    setEditingUser(selectedUser);

    setFormData({
      name: selectedUser.name || "",
      email: selectedUser.email || "",
      password: "",
      phone: selectedUser.phone || "",
      role: selectedUser.role || "CLIENT",
      address: selectedUser.ownerProfile?.address || "",
      specialization: selectedUser.doctorProfile?.specialization || "",
      description: selectedUser.doctorProfile?.description || "",
    });

    setShowCreateModal(true);
  };

  if (loading) {
    return (
      <div className="page-card">
        <h1>{pageTitle}</h1>
        <p>Loading users...</p>
      </div>
    );
  }

  return (
    <div className="users-page">
      <div className="page-card users-top-card">
        <div>
          <h1>{pageTitle}</h1>
          <p>{pageDescription}</p>
        </div>

        <button
          type="button"
          className="create-user-toggle"
          onClick={openCreateModal}
        >
          {createButtonLabel}
        </button>
      </div>

      {error && !showCreateModal && <p className="alert alert-error">{error}</p>}

      {successMessage && (
        <p className="alert alert-success">{successMessage}</p>
      )}

      <div className="page-card">
        <h2>{listTitle}</h2>

        <div className="table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Profile Info</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {visibleUsers.length === 0 ? (
                <tr>
                  <td colSpan="7">No users found</td>
                </tr>
              ) : (
                visibleUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.phone || "-"}</td>
                    <td>
                      <span className={`role-badge ${user.role.toLowerCase()}`}>
                        {user.role}
                      </span>
                    </td>
                    <td>{getProfileInfo(user)}</td>
                    <td>
                      {user.isActive ? (
                        <span className="status-active">Active</span>
                      ) : (
                        <span className="status-inactive">Inactive</span>
                      )}
                    </td>
                    <td>
                      <div className="user-table-actions">
                        <button
                          type="button"
                          className="edit-user-button"
                          onClick={() => openEditModal(user)}
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <div className="user-modal-overlay" onClick={closeCreateModal}>
          <div
            className="user-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="user-modal-header">
              <div>
                <h2>{editingUser ? "Edit User" : createButtonLabel}</h2>
                <p>
                  {editingUser
                    ? "Update user information."
                    : "Fill in the information to create a new system user."}
                </p>
              </div>

              <button type="button" onClick={closeCreateModal}>
                ×
              </button>
            </div>

            {error && <p className="alert alert-error">{error}</p>}

            <form onSubmit={handleSubmit} className="user-form">
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder={editingUser ? "Leave empty to keep current password" : ""}
                  required={!editingUser}
                />
              </div>

              <div className="form-group">
                <label>Phone</label>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>Role</label>
                <select name="role" value={formData.role} onChange={handleChange}>
                  {userGroup !== "STAFF" && (
                    <option value="CLIENT">Client</option>
                  )}

                  {userGroup !== "CLIENTS" && (
                    <>
                      <option value="DOCTOR">Doctor</option>
                      <option value="RECEPTION">Reception</option>
                      <option value="ADMIN">Admin</option>
                    </>
                  )}
                </select>
              </div>

              {formData.role === "CLIENT" && (
                <div className="form-group">
                  <label>Address</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                  />
                </div>
              )}

              {formData.role === "DOCTOR" && (
                <>
                  <div className="form-group">
                    <label>Specialization</label>
                    <input
                      type="text"
                      name="specialization"
                      value={formData.specialization}
                      onChange={handleChange}
                      placeholder="Example: Surgery"
                    />
                  </div>

                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      placeholder="Short doctor description"
                    />
                  </div>
                </>
              )}

              <div className="user-modal-actions">
                <button type="submit" disabled={creating}>
                  {creating
                    ? editingUser
                      ? "Saving..."
                      : "Creating..."
                    : editingUser
                      ? "Save Changes"
                      : createButtonLabel}
                </button>

                <button
                  type="button"
                  className="secondary-user-button"
                  onClick={closeCreateModal}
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

export default UsersPage;