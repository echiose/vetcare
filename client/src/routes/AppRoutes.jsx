import { Navigate, Route, Routes } from "react-router-dom";

import Login from "../pages/Login";
import Register from "../pages/Register";
import DashboardRedirect from "../pages/DashboardRedirect";

import DashboardLayout from "../layouts/DashboardLayout";

import AdminDashboard from "../pages/AdminDashboard";
import DoctorDashboard from "../pages/DoctorDashboard";
import ReceptionDashboard from "../pages/ReceptionDashboard";
import ClientDashboard from "../pages/ClientDashboard";

import UsersPage from "../pages/UsersPage";
import PetsPage from "../pages/PetsPage";
import AppointmentsPage from "../pages/AppointmentsPage";
import MedicalRecordsPage from "../pages/MedicalRecordsPage";
import NotificationsPage from "../pages/NotificationsPage";
import SchedulePage from "../pages/SchedulePage";
import DoctorSchedulePage from "../pages/DoctorSchedulePage";
import ClinicSettingsPage from "../pages/ClinicSettingsPage";
import ServicesPage from "../pages/ServicesPage";
import RoomsPage from "../pages/RoomsPage";
import ProfilePage from "../pages/ProfilePage";
import ClientClinicInfoPage from "../pages/ClientClinicInfoPage";
import PetDetailPage from "../pages/PetDetailPage";
import AdminInventoryPage from "../pages/AdminInventoryPage";
import ClientShopPage from "../pages/ClientShopPage";
import AdminOrdersPage from "../pages/AdminOrdersPage";
import ClientCartPage from "../pages/ClientCartPage";
import ClientOrdersPage from "../pages/ClientOrdersPage";
import ReceptionInventoryPage from "../pages/ReceptionInventoryPage";

import ProtectedRoute from "./ProtectedRoute";

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardRedirect />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route path="/admin" element={<DashboardLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="clients" element={<UsersPage userGroup="CLIENTS" />} />
          <Route path="staff" element={<UsersPage userGroup="STAFF" />} />
          <Route path="pets" element={<PetsPage />} />
          <Route path="pets/:petId" element={<PetDetailPage />} />
          <Route path="appointments" element={<AppointmentsPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="medical-records" element={<MedicalRecordsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="clinic-info" element={<ClientClinicInfoPage />} />
          <Route path="clinic-settings" element={<ClinicSettingsPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="rooms" element={<RoomsPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />

        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["DOCTOR"]} />}>
        <Route path="/doctor" element={<DashboardLayout />}>
          <Route index element={<DoctorDashboard />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="appointments" element={<AppointmentsPage />} />
          <Route path="schedule" element={<DoctorSchedulePage />} />
          <Route path="pets" element={<PetsPage />} />
          <Route path="pets/:petId" element={<PetDetailPage />} />
          <Route path="medical-records" element={<MedicalRecordsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["RECEPTION"]} />}>
        <Route path="/reception" element={<DashboardLayout />}>
          <Route index element={<ReceptionDashboard />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="pets" element={<PetsPage />} />
          <Route path="pets/:petId" element={<PetDetailPage />} />
          <Route path="appointments" element={<AppointmentsPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="rooms" element={<RoomsPage />} />
          <Route path="inventory" element={<ReceptionInventoryPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["CLIENT"]} />}>
        <Route path="/client" element={<DashboardLayout />}>
          <Route index element={<ClientDashboard />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="pets" element={<PetsPage />} />
          <Route path="pets/:petId" element={<PetDetailPage />} />
          <Route path="appointments" element={<AppointmentsPage />} />
          <Route path="clinic-info" element={<ClientClinicInfoPage />} />
          <Route path="medical-records" element={<MedicalRecordsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="shop" element={<ClientShopPage />} />
          <Route path="cart" element={<ClientCartPage />} />
          <Route path="orders" element={<ClientOrdersPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default AppRoutes;
