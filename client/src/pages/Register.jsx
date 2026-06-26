import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

const authImage = "/images/register-pets.jpg";
const logoImage = "/images/vetcare-logo.png";

const Register = () => {
  const navigate = useNavigate();
  const { register, user, loading, isAuthenticated, getDashboardPath } =
    useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

    if (formData.password.length < 6) {
      setError("Password should be at least 6 characters");
      return;
    }

    setSubmitting(true);

    try {
      await register(formData);
      navigate("/login", {
        replace: true,
        state: {
          email: formData.email,
          message: "Account created successfully. Please log in.",
        },
      });
    } catch (error) {
      setError(error.response?.data?.message || "Registration failed");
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
      <div className="auth-card auth-card-register">
        <div
          className="auth-image-panel"
          style={{ backgroundImage: `url(${authImage})` }}
        >
          <div className="auth-image-overlay"></div>

          <div className="auth-image-content">
            <h1>Create your VetCare account</h1>
            <p>Manage your pets, appointments and medical history online.</p>
          </div>
        </div>

        <div className="auth-form-panel">
          <img src={logoImage} alt="VetCare logo" className="auth-logo-img" />

          <div className="auth-form-box">
            <h2>Client Registration</h2>
            <p>
              This form is only for clients. Doctors and reception staff are
              created by the administrator.
            </p>

            {error && <div className="auth-error">{error}</div>}

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="auth-form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  name="name"
                  placeholder="Your full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="auth-form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  placeholder="your@email.com"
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
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={handleChange}
                  minLength={6}
                  required
                />
              </div>

              <div className="auth-form-group">
                <label>Phone</label>
                <input
                  type="text"
                  name="phone"
                  placeholder="+359..."
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="auth-form-group">
                <label>Address</label>
                <input
                  type="text"
                  name="address"
                  placeholder="City, street, number"
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>

              <button type="submit" className="auth-button" disabled={submitting}>
                {submitting ? "Creating account..." : "Create Client Account"}
              </button>
            </form>

            <p className="auth-switch">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
