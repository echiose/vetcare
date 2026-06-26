const path = require("path"); // import path module to handle file paths
const express = require("express"); // import Express framework
const cors = require("cors"); // import CORS middleware to allow cross-origin requests (between React and Express)

const authRoutes = require("./routes/authRoutes"); // import auth routes
const userRoutes = require("./routes/userRoutes"); // import user routes (for managing users, only accessible by ADMIN role)
const petRoutes = require("./routes/petRoutes"); // import pet routes (for managing pets, accessible by ADMIN, RECEPTION, and CLIENT roles)
const roomRoutes = require("./routes/roomRoutes"); // import room routes (for managing rooms, only accessible by ADMIN role)
const clinicServiceRoutes = require("./routes/clinicServiceRoutes"); // import clinic service routes (for managing clinic services, only accessible by ADMIN role)
const appointmentRoutes = require("./routes/appointmentRoutes"); // import appointment routes (for managing appointments, accessible by ADMIN, RECEPTION, and CLIENT roles)
const medicalRecordRoutes = require("./routes/medicalRecordRoutes"); // import medical record routes (for managing medical records, accessible by ADMIN, DOCTOR, and CLIENT roles)
const notificationRoutes = require("./routes/notificationRoutes"); // import notification routes (for managing notifications, accessible by ADMIN and CLIENT roles)
const ownerRoutes = require("./routes/ownerRoutes"); // import owner routes (for managing pet owners, accessible by ADMIN and RECEPTION roles)
const doctorRoutes = require("./routes/doctorRoutes"); // import doctor routes (for managing doctors, accessible by ADMIN and RECEPTION roles)
const clinicSettingsRoutes = require("./routes/clinicSettingsRoutes"); // import clinic settings routes (for managing clinic settings, only accessible by ADMIN role)
const inventoryRoutes = require("./routes/inventoryRoutes"); // import inventory/shop routes

const app = express(); // create an Express app

app.use(cors()); // enable CORS for all routes (allow requests from React frontend)
app.use(express.json()); // enable parsing of JSON request bodies (for POST requests)
app.use("/uploads", express.static(path.join(process.cwd(), "uploads"))); // serve uploaded files statically from the /uploads URL path

app.get("/", (req, res) => {
  res.json({
    message: "VetCare API is running now",
  });
});

app.use("/api/auth", authRoutes); // use auth routes for any requests to /api/auth/*
app.use("/api/users", userRoutes); // use user routes for any requests to /api/users/*
app.use("/api/pets", petRoutes); // use pet routes for any requests to /api/pets/*
app.use("/api/owners", ownerRoutes); // use owner routes for any requests to /api/owners/*
app.use("/api/doctors", doctorRoutes); // use doctor routes for any requests to /api/doctors/*
app.use("/api/rooms", roomRoutes); // use room routes for any requests to /api/rooms/*
app.use("/api/clinic-services", clinicServiceRoutes); // use clinic service routes for any requests to /api/clinic-services/*
app.use("/api/appointments", appointmentRoutes); // use appointment routes for any requests to /api/appointments/*
app.use("/api/medical-records", medicalRecordRoutes); // use medical record routes for any requests to /api/medical-records/*
app.use("/api/notifications", notificationRoutes); // use notification routes for any requests to /api/notifications/*
app.use("/api/clinic-settings", clinicSettingsRoutes); // use clinic settings routes for any requests to /api/clinic-settings/*
app.use("/api/inventory", inventoryRoutes); // use inventory routes for products, cart and orders

module.exports = app; // export the Express app to be used in server.js
