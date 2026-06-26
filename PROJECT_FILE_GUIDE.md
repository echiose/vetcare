# VetCare Project File Guide

This document explains the main files in the VetCare project and highlights the most important code paths. It excludes generated folders such as `node_modules`, `dist`, uploaded files, and Prisma migration internals except where they matter conceptually.

## Project Overview

VetCare is a full-stack veterinary clinic system.

- Backend: Node.js, Express, Prisma, PostgreSQL.
- Frontend: React, Vite, React Router, Axios.
- Main roles: `ADMIN`, `DOCTOR`, `RECEPTION`, `CLIENT`.
- Main domains: users, pets, appointments, medical records, clinic settings, notifications, inventory/shop/orders.

Typical request flow:

```txt
React page -> client/src/api/axios.js -> Express route -> controller -> service -> Prisma -> PostgreSQL
```

## Root Files

### `README.md`

General project notes. Use this as the first place for setup instructions if maintained.

### `USE_CASE_DIAGRAM.md`

Use case documentation for project actors and scenarios.

### `PROJECT_FILE_GUIDE.md`

This file. It explains the structure and important code.

## Backend

### `server/package.json`

Defines backend dependencies and scripts.

Important scripts:

```json
"dev": "nodemon server.js",
"start": "node server.js",
"seed:admin": "node src/utils/seedAdmin.js"
```

### `server/server.js`

Starts the Express server. It imports `src/app.js`, loads environment configuration, and listens on the configured port.

### `server/src/app.js`

Central Express app configuration.

Important responsibilities:

- Enables CORS.
- Enables JSON request parsing.
- Serves uploaded files from `/uploads`.
- Mounts all API route groups.

Important route registrations:

```js
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/pets", petRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/medical-records", medicalRecordRoutes);
app.use("/api/inventory", inventoryRoutes);
```

When adding a new backend module, usually add its route here.

### `server/src/config/prisma.js`

Creates and exports the Prisma client used by services.

Most backend database access goes through:

```js
const prisma = require("../config/prisma");
```

## Prisma Schema

### `server/prisma/schema.prisma`

Defines the database models and enums.

Important enums:

- `UserRole`: `ADMIN`, `DOCTOR`, `RECEPTION`, `CLIENT`.
- `AppointmentStatus`: `REQUESTED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`.
- `OrderStatus`: `NEW`, `PROCESSING`, `HANDED`, `DELIVERED`, `CANCELLED`.
- `NotificationType`: appointment, vaccine, follow-up, order notifications.
- `StockMovementType`: `IN`, `OUT`, `ADJUSTMENT`, `ORDER_CREATED`, `ORDER_CANCELLED`.

Important models:

- `User`: login account and role.
- `OwnerProfile`: client profile, address, pets, orders, cart, prescriptions.
- `DoctorProfile`: doctor info, appointments, medical records.
- `Pet`: patient owned by a client.
- `Appointment`: booking between owner, pet, doctor, service, and optional room.
- `MedicalRecord`: record created from an appointment.
- `Prescription`: can be custom title or linked to a `Product`.
- `ProductCategory`, `Product`: inventory/shop catalog.
- `Cart`, `CartItem`: client cart.
- `Order`, `OrderItem`: shop orders.
- `StockMovement`: audit history of inventory changes.
- `NotificationLog`: email/notification history.

Important relationship example:

```prisma
model MedicalRecord {
  appointmentId String @unique
  petId         String
  doctorId      String

  prescriptions Prescription[]
  attachments   Attachment[]
}
```

This means one appointment can have one medical record, and that record can have many prescriptions and attachments.

## Backend Middlewares

### `server/src/middlewares/authMiddleware.js`

Handles authentication and authorization.

Important functions:

- `protect`: verifies JWT, loads user, attaches `req.user`.
- `authorize(...roles)`: blocks access if the current role is not allowed.

Important pattern:

```js
router.use(protect);
router.get("/", authorize("ADMIN"), controller.getAll);
```

### `server/src/middlewares/uploadMiddleware.js`

Configures file upload for medical record attachments via Multer.

Used by:

```js
router.post("/:id/attachments", uploadMedicalFiles, medicalRecordController.addAttachments);
```

## Backend Routes

Routes map HTTP endpoints to controllers.

### `server/src/routes/authRoutes.js`

Auth endpoints such as login/register/profile.

### `server/src/routes/userRoutes.js`

Admin user management.

### `server/src/routes/petRoutes.js`

Pet CRUD and access-controlled pet queries.

### `server/src/routes/ownerRoutes.js`

Owner/client profile list. Used by admin/reception and now by admin order creation.

Important endpoint:

```txt
GET /api/owners
```

### `server/src/routes/doctorRoutes.js`

Doctor list and doctor profile management.

### `server/src/routes/appointmentRoutes.js`

Appointment CRUD, free slots, status changes, rescheduling.

### `server/src/routes/medicalRecordRoutes.js`

Medical timeline, records, prescriptions, and attachments.

Important endpoints:

```txt
GET  /api/medical-records/pet/:petId/timeline
POST /api/medical-records
PUT  /api/medical-records/:id
POST /api/medical-records/:id/prescriptions
POST /api/medical-records/:id/attachments
```

### `server/src/routes/inventoryRoutes.js`

Inventory, shop, cart, and order endpoints.

Important endpoints:

```txt
GET    /api/inventory/categories
POST   /api/inventory/categories
GET    /api/inventory/products
POST   /api/inventory/products
POST   /api/inventory/products/:id/stock
GET    /api/inventory/stock-movements
GET    /api/inventory/cart
POST   /api/inventory/cart/items
POST   /api/inventory/orders
POST   /api/inventory/orders/from-cart
PATCH  /api/inventory/orders/:id/status
```

### `server/src/routes/notificationRoutes.js`

Admin and client notifications.

### `server/src/routes/clinicSettingsRoutes.js`

Clinic settings such as working hours, address, phone, email.

### `server/src/routes/clinicServiceRoutes.js`

Clinic appointment services.

### `server/src/routes/roomRoutes.js`

Rooms used for appointments.

## Backend Controllers

Controllers are thin request/response wrappers. Most business logic belongs to services.

### `server/src/controllers/authController.js`

Receives auth requests and calls `authService`.

### `server/src/controllers/userController.js`

Admin user management controller.

### `server/src/controllers/petController.js`

Pet request handlers.

### `server/src/controllers/appointmentController.js`

Appointment request handlers. Calls appointment service and notification service where needed.

### `server/src/controllers/medicalRecordController.js`

Handles medical records, prescriptions, and attachment upload responses.

Important functions:

```js
createMedicalRecord(req, res)
updateMedicalRecord(req, res)
addPrescription(req, res)
addAttachments(req, res)
```

### `server/src/controllers/inventoryController.js`

Handles inventory/shop/order requests.

Important functions:

```js
createProduct
adjustStock
createOrderFromCart
createOrderByAdmin
updateOrderStatus
```

### Other controllers

- `ownerController.js`: returns owner/client list.
- `doctorController.js`: doctor list/profile endpoints.
- `roomController.js`: room CRUD.
- `clinicServiceController.js`: clinic service CRUD.
- `clinicSettingsController.js`: public/admin clinic settings.
- `notificationController.js`: notification list and test email.

## Backend Services

Services contain the main business rules.

### `server/src/services/authService.js`

Handles registration, login, JWT creation, password hashing.

Important logic:

- creates `OwnerProfile` for clients;
- creates `DoctorProfile` for doctors when needed;
- returns user profile with role-specific profile attached.

### `server/src/services/userService.js`

Admin user CRUD and profile updates.

Important behavior:

- updates owner address when editing client users;
- handles active/inactive status.

### `server/src/services/petService.js`

Pet access rules.

Important behavior:

- Clients see only their pets.
- Admin/reception can manage broader pet data.
- Doctor access is based on appointment history.

### `server/src/services/appointmentService.js`

Appointment scheduling rules.

Important responsibilities:

- prevents double booking;
- checks doctor/room availability;
- computes free slots;
- restricts access by role;
- updates status.

Important concept:

```js
// Doctor gets only own appointments.
// Client gets only own appointments.
// Admin/reception can filter more broadly.
```

### `server/src/services/medicalRecordService.js`

Medical record rules.

Important responsibilities:

- gets pet timeline;
- creates a medical record from an appointment;
- updates medical records;
- adds prescriptions;
- adds attachments;
- controls doctor/admin/client access.

Important access rule:

```js
// Admin can manage all records.
// Doctor can manage records for appointments they conducted.
// Doctor can read colleague records for pets they have had appointments with.
// Client can read records for their own pets.
```

Important prescription logic:

```js
if (!title && !product) {
  throw new Error("Prescription title or productId is required");
}
```

This allows custom prescriptions or product-linked prescriptions.

### `server/src/services/inventoryService.js`

Inventory, cart, and order business logic.

Important responsibilities:

- product/category management;
- stock adjustments and stock movement history;
- client cart;
- client checkout;
- admin order creation;
- order status update notifications;
- prescription-only product enforcement.

Important product access logic:

```js
if (product.requiresPrescription) {
  const prescriptionAvailable = await hasActivePrescription(ownerId, productId);
  if (!prescriptionAvailable) {
    throw new Error("This product requires an active prescription");
  }
}
```

Important stock movement logic:

```js
type: "ORDER_CREATED",
quantity: -item.quantity,
reason: `Order ${order.id}`,
```

Important admin order creation:

```js
POST /api/inventory/orders
{
  "ownerId": "...",
  "items": [{ "productId": "...", "quantity": 2 }]
}
```

The service validates stock and prescriptions, creates order items, decrements stock, and creates `StockMovement` rows.

### `server/src/services/notificationService.js`

Creates notification logs and sends email.

Important types:

- appointment confirmation;
- appointment cancellation;
- appointment reminder;
- order status updates.

### Other services

- `emailService.js`: sends email through configured transport.
- `ownerService.js`: returns owner list with user and pets.
- `doctorService.js`: doctor data operations.
- `roomService.js`: room CRUD.
- `clinicServiceService.js`: clinic service CRUD.
- `clinicSettingsService.js`: clinic public/admin settings.

### `server/src/jobs/reminderJob.js`

Scheduled reminder job. Used for reminder notifications.

### `server/src/utils/seedAdmin.js`

Creates an admin account from seed configuration.

## Frontend Entry Files

### `client/src/main.jsx`

React app entry point. Mounts the app into the DOM.

### `client/src/App.jsx`

Wraps global providers and renders routes.

### `client/src/api/axios.js`

Central Axios instance.

Important behavior:

```js
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("vetcare_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

Every authenticated API request uses this token automatically.

### `client/src/context/AuthContext.jsx`

Stores authenticated user and token state.

Important responsibilities:

- login;
- logout;
- load user from localStorage;
- expose `user` to pages/layouts.

## Frontend Routing and Layout

### `client/src/routes/AppRoutes.jsx`

Defines all frontend routes and role-protected sections.

Important route groups:

```jsx
<ProtectedRoute allowedRoles={["ADMIN"]}>...</ProtectedRoute>
<ProtectedRoute allowedRoles={["DOCTOR"]}>...</ProtectedRoute>
<ProtectedRoute allowedRoles={["RECEPTION"]}>...</ProtectedRoute>
<ProtectedRoute allowedRoles={["CLIENT"]}>...</ProtectedRoute>
```

Important admin pages:

- `/admin/inventory`
- `/admin/orders`
- `/admin/medical-records`
- `/admin/clinic-info`

Important client shop pages:

- `/client/shop`
- `/client/cart`
- `/client/orders`

### `client/src/routes/ProtectedRoute.jsx`

Blocks access when user is not logged in or does not have an allowed role.

### `client/src/layouts/DashboardLayout.jsx`

Main authenticated layout and sidebar.

Important behavior:

- Sidebar changes based on `user.role`.
- Admin sees management sections.
- Client sees shop/cart/orders as separate sidebar entries.

### `client/src/layouts/DashboardLayout.css`

Sidebar and dashboard layout styling.

## Frontend Auth Pages

### `client/src/pages/Login.jsx`

Login page. Calls auth context login.

### `client/src/pages/Register.jsx`

Client registration page.

### `client/src/pages/Auth.css`

Shared auth page styling.

## Frontend Dashboard Pages

### `client/src/pages/DashboardRedirect.jsx`

Redirects `/dashboard` to the correct role dashboard.

### `client/src/pages/AdminDashboard.jsx`

Admin summary dashboard.

### `client/src/pages/DoctorDashboard.jsx`

Doctor dashboard with appointments and patient shortcuts.

### `client/src/pages/ReceptionDashboard.jsx`

Reception dashboard with appointment workflow shortcuts.

### `client/src/pages/ClientDashboard.jsx`

Client dashboard with pet and care reminders.

### `client/src/pages/DashboardStats.css`

Shared dashboard statistic styling.

## Frontend Patient and Pet Pages

### `client/src/pages/PetsPage.jsx`

Pet list and pet management.

Important behavior:

- Cards open the dedicated pet profile route.
- Admin/reception can manage multiple owners.
- Client sees own pets.

### `client/src/pages/PetDetailPage.jsx`

Dedicated pet profile.

Important sections:

- overview;
- vaccinations;
- allergies;
- appointments;
- medical timeline link.

### `client/src/pages/MedicalRecordsPage.jsx`

Medical timeline and record management.

Important UI:

- pet card picker;
- appointment timeline;
- add medical record for appointments without one;
- edit existing medical records;
- add prescriptions;
- upload attachments.

Important current prescription behavior:

- Doctor/admin can add prescription through custom title.
- Doctor/admin can also search inventory products with `stock > 0`.
- If a product is selected, frontend sends `productId`.

Important snippet:

```js
await api.post(`/medical-records/${recordId}/prescriptions`, {
  productId: form.productId || null,
  title: form.title,
  dosage: form.dosage,
  instructions: form.instructions,
  validUntil: form.validUntil || null,
});
```

### `client/src/pages/MedicalRecordsPage.css`

Styles pet picker, timeline, inline medical forms, prescription product search, and record cards.

## Frontend Appointment Pages

### `client/src/pages/AppointmentsPage.jsx`

Appointment list, filters, create appointment modal, reschedule/status actions.

Important behavior:

- role-aware create form;
- client can book with "any available doctor";
- reception dashboard can deep-link into create form;
- doctor/room/service/date filters.

### `client/src/pages/AppointmentsPage.css`

Appointment list, filters, status tabs, and appointment creation modal styling.

### `client/src/pages/SchedulePage.jsx`

Admin/reception schedule view.

### `client/src/pages/DoctorSchedulePage.jsx`

Doctor-specific schedule view.

## Frontend Clinic Management Pages

### `client/src/pages/ClientClinicInfoPage.jsx`

Shared clinic info page.

Important behavior:

- Client sees read-only public clinic info.
- Admin can edit public info, doctors, and services.
- Admin preview filters inactive doctors/services so it matches client view.

### `client/src/pages/ClinicSettingsPage.jsx`

Admin clinic settings page for work hours and contact data.

### `client/src/pages/ServicesPage.jsx`

Clinic service management.

### `client/src/pages/RoomsPage.jsx`

Room management.

### `client/src/pages/UsersPage.jsx`

Admin staff/client management.

### `client/src/pages/ProfilePage.jsx`

Current user profile page.

## Frontend Inventory and Orders

### `client/src/pages/AdminInventoryPage.jsx`

Admin inventory management.

Important tabs:

- Products;
- Categories;
- Stock Movements.

Important behavior:

- Create/edit product via modal.
- Create/edit category via modal.
- Adjust stock from product card.
- Stock movement history has colored movement badges.
- Search categories and stock movements.

Important stock change call:

```js
await api.post(`/inventory/products/${selectedStockProduct.id}/stock`, {
  type: stockForm.type || "IN",
  quantity: Number(stockForm.quantity),
  reason: stockForm.reason,
});
```

### `client/src/pages/AdminOrdersPage.jsx`

Admin order management.

Important behavior:

- Search/filter orders.
- Click order card to open order details modal.
- Change status through modal, not dropdown.
- Create order manually for a selected client.
- Client and product selectors are searchable dropdowns.

Important create order call:

```js
await api.post("/inventory/orders", {
  ownerId: createOrderForm.ownerId,
  items: createOrderForm.items.map((item) => ({
    productId: item.productId,
    quantity: Number(item.quantity),
  })),
});
```

### `client/src/pages/ClientShopPage.jsx`

Client product catalog.

Important behavior:

- Category cards instead of dropdown.
- Selected category description appears above products.
- Add to cart button respects backend product availability.

### `client/src/pages/ClientCartPage.jsx`

Client cart page.

Important behavior:

- update quantity;
- remove item;
- create order from cart.

### `client/src/pages/ClientOrdersPage.jsx`

Client order history.

Important behavior:

- shows order status and product summary.

### `client/src/pages/ClientShopPage.css`

Shared styling for shop, cart, and client orders.

## Frontend Notifications

### `client/src/pages/NotificationsPage.jsx`

Admin/client notification page.

Important behavior:

- Admin sees technical notification details.
- Client sees simplified notification feed.

### `client/src/pages/NotificationsPage.css`

Notification styling.

## Frontend CSS Files

Most page CSS files are colocated with their page component. Examples:

- `AdminInventoryPage.css`: admin inventory layout, modals, stock movement badges.
- `AdminOrdersPage.css`: admin order cards, status badges, modals.
- `MedicalRecordsPage.css`: pet picker, timeline, medical forms.
- `AppointmentsPage.css`: filters, cards, appointment modal.
- `PetsPage.css`: pet cards and pet forms.

When changing a page, start with the matching `.jsx` and `.css` file.

## Public Assets

### `client/public/images/*`

Auth and branding images.

### `client/public/icons.svg`

Icon sprite/static icons.

### `client/public/favicon.svg`

Browser favicon.

## Build and Development

Backend:

```bash
npm --prefix server start
npm --prefix server run dev
```

Frontend:

```bash
npm --prefix client run dev
npm --prefix client run build
```

Known local verification command used during development:

```bash
npm.cmd --prefix client run build
```

## Important Workflows

### Create Appointment

Frontend:

- `AppointmentsPage.jsx`

Backend:

- `appointmentRoutes.js`
- `appointmentController.js`
- `appointmentService.js`

Important rules:

- checks doctor availability;
- checks room availability;
- prevents double booking;
- creates notifications.

### Medical Record and Prescription

Frontend:

- `MedicalRecordsPage.jsx`

Backend:

- `medicalRecordRoutes.js`
- `medicalRecordController.js`
- `medicalRecordService.js`

Important rules:

- Admin can manage all.
- Doctor can manage own records.
- Doctor can read colleague records for shared patients.
- Prescription can be custom or linked to inventory product.

### Client Shop Checkout

Frontend:

- `ClientShopPage.jsx`
- `ClientCartPage.jsx`
- `ClientOrdersPage.jsx`

Backend:

- `inventoryRoutes.js`
- `inventoryController.js`
- `inventoryService.js`

Important rules:

- prescription-only products require active prescription;
- checkout decrements stock;
- checkout creates stock movement;
- order status changes create notifications.

### Admin Inventory Management

Frontend:

- `AdminInventoryPage.jsx`

Backend:

- `inventoryService.js`

Important rules:

- `IN` adds stock;
- `OUT` removes stock;
- `ADJUSTMENT` sets exact stock;
- `ORDER_CREATED` decrements stock after order;
- `ORDER_CANCELLED` restores stock after cancellation.

## Where To Make Common Changes

### Add a new backend module

1. Add service in `server/src/services`.
2. Add controller in `server/src/controllers`.
3. Add routes in `server/src/routes`.
4. Register route in `server/src/app.js`.
5. Add frontend page/route if needed.

### Add a new frontend page

1. Create `client/src/pages/NewPage.jsx`.
2. Create `client/src/pages/NewPage.css`.
3. Import it in `client/src/routes/AppRoutes.jsx`.
4. Add sidebar link in `DashboardLayout.jsx`.

### Add a new database model

1. Update `server/prisma/schema.prisma`.
2. Create migration.
3. Generate Prisma client.
4. Add service/controller/routes as needed.

## Notes

- Keep business rules in backend services, not only in frontend.
- Frontend can hide unavailable buttons, but backend must still validate permissions.
- Use Prisma relations instead of manual joins.
- Keep role checks consistent between `ProtectedRoute`, routes, and services.
