import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./DashboardLayout.css";

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const location = useLocation();

  const [openGroups, setOpenGroups] = useState({
    "Patient Management": true,
    Scheduling: true,
    Communication: true,
    "Clinic Management": true,
  });

  const isItemActive = (item) => {
    if (item.exact) {
      return location.pathname === item.path;
    }

    return (
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`)
    );
  };

  const isGroupActive = (group) => {
    return group.items?.some((item) => isItemActive(item));
  };

  const toggleGroup = (label) => {
    setOpenGroups((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  useEffect(() => {
    getMenuItems().forEach((item) => {
      if (item.type === "group" && isGroupActive(item)) {
        setOpenGroups((prev) => ({
          ...prev,
          [item.label]: true,
        }));
      }
    });
  }, [location.pathname, user?.role]);

  const getMenuItems = () => {
    if (user?.role === "ADMIN") {
      return [
        { type: "link", label: "Dashboard", path: "/admin", exact: true },
        { type: "link", label: "Profile", path: "/admin/profile" },

        {
          type: "group",
          label: "Patient Management",
          items: [
            { label: "Clients", path: "/admin/clients" },
            { label: "Pets", path: "/admin/pets" },
            { label: "Medical Records", path: "/admin/medical-records" },
          ],
        },
        {
          type: "group",
          label: "Scheduling",
          items: [
            { label: "Appointments", path: "/admin/appointments" },
            { label: "Schedule", path: "/admin/schedule" },
          ],
        },

        {
          type: "group",
          label: "Communication",
          items: [
            { label: "Notifications", path: "/admin/notifications" },
          ],
        },
        {
          type: "group",
          label: "Clinic Management",
          items: [
            { label: "Staff Members", path: "/admin/staff" },
            { label: "Clinic Info", path: "/admin/clinic-info" },
            { label: "Services", path: "/admin/services" },
            { label: "Rooms", path: "/admin/rooms" },
            { label: "Clinic Settings", path: "/admin/clinic-settings" },
          ],
        },
        {
          type: "group",
          label: "Shop/Inventory",
          items: [
            { label: "Inventory", path: "/admin/inventory" },
            { label: "Orders", path: "/admin/orders" },
          ],
        },
      ];
    }

    if (user?.role === "RECEPTION") {
      return [
        { type: "link", label: "Dashboard", path: "/reception", exact: true },
        { type: "link", label: "Profile", path: "/reception/profile" },
        { type: "link", label: "Appointments", path: "/reception/appointments" },
        { type: "link", label: "Schedule", path: "/reception/schedule" },
        { type: "link", label: "Pets", path: "/reception/pets" },
        { type: "link", label: "Services", path: "/reception/services" },
        { type: "link", label: "Rooms", path: "/reception/rooms" },
        { type: "link", label: "Inventory", path: "/reception/inventory" },
      ];
    }

    if (user?.role === "DOCTOR") {
      return [
        { type: "link", label: "Dashboard", path: "/doctor", exact: true },
        { type: "link", label: "Profile", path: "/doctor/profile" },
        { type: "link", label: "Appointments", path: "/doctor/appointments" },
        { type: "link", label: "Schedule", path: "/doctor/schedule" },
        { type: "link", label: "Pets", path: "/doctor/pets" },
        { type: "link", label: "Medical Records", path: "/doctor/medical-records" },
      ];
    }

    if (user?.role === "CLIENT") {
      return [
        { type: "link", label: "Dashboard", path: "/client", exact: true },
        { type: "link", label: "Profile", path: "/client/profile" },
        { type: "link", label: "My Pets", path: "/client/pets" },
        { type: "link", label: "My Appointments", path: "/client/appointments" },
        { type: "link", label: "Clinic Info", path: "/client/clinic-info" },
        { type: "link", label: "Medical History", path: "/client/medical-records" },
        { type: "link", label: "Shop", path: "/client/shop" },
        { type: "link", label: "Cart", path: "/client/cart" },
        { type: "link", label: "My Orders", path: "/client/orders" },
        { type: "link", label: "Notifications", path: "/client/notifications" },
      ];
    }

    return [];
  };

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div>
          <div className="sidebar-logo">
            <h2>VetCare</h2>
            <p className="sidebar-role">{user?.role}</p>
            <span className="sidebar-email">{user?.email}</span>
          </div>

          <nav className="sidebar-nav">
            <nav className="sidebar-nav">
              {getMenuItems().map((item) => {
                if (item.type === "group") {
                  const groupActive = isGroupActive(item);
                  const isOpen = openGroups[item.label];

                  return (
                    <div
                      key={item.label}
                      className={`sidebar-group ${groupActive ? "active" : ""}`}
                    >
                      <button
                        type="button"
                        className={`sidebar-group-button ${groupActive ? "active" : ""}`}
                        onClick={() => toggleGroup(item.label)}
                      >
                        <span>{item.label}</span>
                        <span className={`sidebar-group-arrow ${isOpen ? "open" : ""}`}>
                          ▾
                        </span>
                      </button>

                      {isOpen && (
                        <div className="sidebar-submenu">
                          {item.items.map((child) => (
                            <NavLink
                              key={child.path}
                              to={child.path}
                              className={({ isActive }) =>
                                isActive ? "sidebar-sublink active" : "sidebar-sublink"
                              }
                            >
                              {child.label}
                            </NavLink>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.exact}
                    className={({ isActive }) =>
                      isActive ? "sidebar-link active" : "sidebar-link"
                    }
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </nav>
        </div>

        <button onClick={handleLogout} className="sidebar-logout-button">
          Logout
        </button>
      </aside>

      <main className="dashboard-main">
        <div className="dashboard-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
