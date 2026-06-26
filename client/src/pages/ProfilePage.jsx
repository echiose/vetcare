import { useEffect, useState } from "react";
import api from "../api/axios";
import "./ProfilePage.css";

const ProfilePage = () => {
  const [profile, setProfile] = useState(null);

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "",
    address: "",
    specialization: "",
    description: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/auth/me");
      const user = response.data.data;

      setProfile(user);

      setProfileForm({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        role: user.role || "",
        address: user.ownerProfile?.address || "",
        specialization: user.doctorProfile?.specialization || "",
        description: user.doctorProfile?.description || "",
      });
    } catch (error) {
      setError(error.response?.data?.message || "Failed to fetch profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleProfileChange = (event) => {
    const { name, value } = event.target;

    setProfileForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;

    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleUpdateProfile = async (event) => {
    event.preventDefault();

    if (!profileForm.name.trim()) {
      setError("Name is required");
      return;
    }

    try {
      setSavingProfile(true);
      setError("");
      setSuccessMessage("");

      const payload = {
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
      };

      if (profile?.role === "CLIENT") {
        payload.address = profileForm.address.trim();
      }

      if (profile?.role === "DOCTOR") {
        payload.specialization = profileForm.specialization.trim();
        payload.description = profileForm.description.trim();
      }

      const response = await api.put("/auth/me", payload);

      setProfile(response.data.data);
      setSuccessMessage("Profile updated successfully");

      await fetchProfile();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (event) => {
    event.preventDefault();

    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setError("Current password and new password are required");
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError("Password confirmation does not match");
      return;
    }

    try {
      setSavingPassword(true);
      setError("");
      setSuccessMessage("");

      await api.put("/auth/me/password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setSuccessMessage("Password updated successfully");
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update password");
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="page-card">
          <h1>Profile</h1>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="page-card profile-top-card">
        <div>
          <h1>Profile</h1>
          <p>Manage your personal information and account password.</p>
        </div>

        <button type="button" onClick={fetchProfile}>
          Refresh
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      <div className="profile-layout">
        <div className="page-card profile-card">
          <div className="profile-card-header">
            <div className="profile-avatar">
              {profileForm.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div>
              <h2>{profileForm.name}</h2>
              <p>{profileForm.email}</p>

              <span className={`profile-role ${profileForm.role.toLowerCase()}`}>
                {profileForm.role}
              </span>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="profile-form">
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                name="name"
                value={profileForm.name}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input type="email" value={profileForm.email} disabled />
              <small>Email can be changed only by administrator.</small>
            </div>

            <div className="form-group">
              <label>Phone</label>
              <input
                type="text"
                name="phone"
                value={profileForm.phone}
                onChange={handleProfileChange}
                placeholder="+359..."
              />
            </div>

            {profile?.role === "CLIENT" && (
              <div className="form-group">
                <label>Address</label>
                <input
                  type="text"
                  name="address"
                  value={profileForm.address}
                  onChange={handleProfileChange}
                  placeholder="Client address"
                />
              </div>
            )}

            {profile?.role === "DOCTOR" && (
              <>
                <div className="form-group">
                  <label>Specialization</label>
                  <input
                    type="text"
                    name="specialization"
                    value={profileForm.specialization}
                    onChange={handleProfileChange}
                    placeholder="Surgery, Dermatology..."
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={profileForm.description}
                    onChange={handleProfileChange}
                    placeholder="Short doctor description"
                  />
                </div>
              </>
            )}

            <div className="profile-actions">
              <button type="submit" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>

        <div className="page-card profile-card">
          <h2>Change Password</h2>
          <p className="profile-card-description">
            Update your password using your current password.
          </p>

          <form onSubmit={handleUpdatePassword} className="profile-form">
            <div className="form-group">
              <label>Current Password</label>
              <input
                type="password"
                name="currentPassword"
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                name="newPassword"
                value={passwordForm.newPassword}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Confirm New Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={passwordForm.confirmPassword}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="profile-actions">
              <button type="submit" disabled={savingPassword}>
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;