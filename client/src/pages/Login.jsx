import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

const authImage = "/images/auth-pets.jpg";
const logoImage = "/images/vetcare-logo.png";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, user, loading, isAuthenticated, getDashboardPath } = useAuth();

  const [formData, setFormData] = useState({
    email: location.state?.email || "",
    password: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    location.state?.message || ""
  );

  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [loading, isAuthenticated, user, navigate, getDashboardPath]);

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
    setSubmitting(true);

    try {
      const loggedUser = await login(formData);
      navigate(getDashboardPath(loggedUser.role), { replace: true });
    } catch (error) {
      setError(error.response?.data?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div
          className="auth-image-panel"
          style={{ backgroundImage: `url(${authImage})` }}
        >
          <div className="auth-image-overlay"></div>

          <div className="auth-image-content">
            <h1>Welcome back to VetCare</h1>
            <p>Veterinary Practice Management System</p>
          </div>
        </div>

        <div className="auth-form-panel">
          <img src={logoImage} alt="VetCare logo" className="auth-logo-img" />

          <div className="auth-form-box">
            <h2>Login</h2>
            <p>Enter your account details to access VetCare.</p>

            {error && <div className="auth-error">{error}</div>}
            {successMessage && (
              <div className="auth-success">{successMessage}</div>
            )}

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="auth-form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  placeholder="example@vetcare.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="auth-form-group">
                <label>Password</label>
                <input
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              <button type="submit" className="auth-button" disabled={submitting}>
                {submitting ? "Logging in..." : "Login"}
              </button>
            </form>

            <p className="auth-switch">
              Do not have a client account?{" "}
              <Link to="/register">Register as client</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
