# VetCare

VetCare is a full-stack veterinary clinic management system. It supports clinic staff, doctors, reception, and clients with role-based dashboards for appointments, pets, medical records, notifications, clinic information, inventory, shop, cart, and orders.

## Tech Stack

### Backend

- Node.js
- Express
- Prisma ORM
- PostgreSQL
- JWT authentication
- Multer for medical record attachments
- Nodemailer for email notifications
- node-cron for reminder jobs

### Frontend

- React
- Vite
- React Router
- Axios
- CSS modules by page/file

## Main Features

- Role-based access for `ADMIN`, `DOCTOR`, `RECEPTION`, and `CLIENT`
- User and staff management
- Client and pet management
- Appointment creation, filtering, status changes, rescheduling, and availability checks
- Doctor schedule and clinic schedule views
- Medical records timeline per pet
- Medical record creation and editing by admin/doctor
- Prescriptions with custom title or inventory product selection
- Medical record attachments
- Client notifications and admin notification logs
- Public clinic info page with admin editing
- Clinic settings, rooms, and services management
- Inventory products, categories, and stock movements
- Client shop, cart, and order history
- Admin order management and manual order creation
- Order status notifications

## Project Structure

```txt
VetCare/
  client/                 React frontend
    src/
      api/                Axios instance
      context/            Auth context
      layouts/            Dashboard layout and sidebar
      pages/              Page components and page CSS
      routes/             Protected routes and app routes

  server/                 Express backend
    prisma/               Prisma schema and migrations
    src/
      config/             Prisma client config
      controllers/        Request/response handlers
      middlewares/        Auth and upload middleware
      routes/             API route definitions
      services/           Business logic
      jobs/               Reminder jobs
      utils/              Utility scripts
```

For a detailed file-by-file explanation, see:

```txt
PROJECT_FILE_GUIDE.md
```

## Roles

### Admin

Admin can manage users, staff, pets, appointments, schedule, medical records, notifications, clinic info, settings, services, rooms, inventory, and orders.

### Doctor

Doctor can manage their own appointments, view accessible patients, create/edit medical records for appointments they conducted, read colleague records for shared patients, and add prescriptions/files to their own records.

### Reception

Reception can manage appointments, schedule, pets, services, and rooms.

### Client

Client can manage their pets, request appointments, view clinic info, view medical history, read notifications, shop products, manage cart, and view orders.

## Backend Setup

Go to the project root and install dependencies:

```bash
npm --prefix server install
```

Create a backend `.env` file in `server/` with values similar to:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/vetcare"
JWT_SECRET="your_jwt_secret"
PORT=5000
SUPPORT_EMAIL="support@vetcare.local"

SMTP_HOST=""
SMTP_PORT=""
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM="VetCare <support@vetcare.local>"
```

Run Prisma migrations:

```bash
npm --prefix server run prisma -- migrate dev
```

Seed admin user if needed:

```bash
npm --prefix server run seed:admin
```

Start backend:

```bash
npm --prefix server start
```

For development:

```bash
npm --prefix server run dev
```

Backend default API base:

```txt
http://localhost:5000/api
```

## Frontend Setup

Install dependencies:

```bash
npm --prefix client install
```

Start frontend:

```bash
npm --prefix client run dev
```

Frontend default URL:

```txt
http://localhost:5173
```

Build frontend:

```bash
npm --prefix client run build
```

On Windows PowerShell, if `npm` script execution is blocked, use:

```bash
npm.cmd --prefix client run build
```

## Important API Areas

### Auth

```txt
/api/auth
```

Handles login, registration, and current user profile.

### Users

```txt
/api/users
```

Admin user and staff/client management.

### Pets and Owners

```txt
/api/pets
/api/owners
```

Pets are linked to owner/client profiles.

### Appointments

```txt
/api/appointments
```

Handles appointment creation, availability, free slots, status changes, cancellation, and rescheduling.

### Medical Records

```txt
/api/medical-records
```

Handles pet timelines, medical records, prescriptions, and attachments.

### Inventory and Orders

```txt
/api/inventory
```

Handles products, categories, stock movements, cart, client checkout, admin order creation, and order status updates.

## Important Frontend Pages

### Admin

- `/admin`
- `/admin/clients`
- `/admin/staff`
- `/admin/pets`
- `/admin/appointments`
- `/admin/schedule`
- `/admin/medical-records`
- `/admin/notifications`
- `/admin/clinic-info`
- `/admin/clinic-settings`
- `/admin/services`
- `/admin/rooms`
- `/admin/inventory`
- `/admin/orders`

### Doctor

- `/doctor`
- `/doctor/appointments`
- `/doctor/schedule`
- `/doctor/pets`
- `/doctor/medical-records`

### Reception

- `/reception`
- `/reception/pets`
- `/reception/appointments`
- `/reception/schedule`
- `/reception/services`
- `/reception/rooms`

### Client

- `/client`
- `/client/pets`
- `/client/appointments`
- `/client/clinic-info`
- `/client/medical-records`
- `/client/notifications`
- `/client/shop`
- `/client/cart`
- `/client/orders`

## Inventory Notes

The inventory module uses these Prisma models:

- `ProductCategory`
- `Product`
- `Cart`
- `CartItem`
- `Order`
- `OrderItem`
- `StockMovement`
- `Prescription`

Stock movement types:

```txt
IN
OUT
ADJUSTMENT
ORDER_CREATED
ORDER_CANCELLED
```

Meaning:

- `IN`: add stock
- `OUT`: remove stock
- `ADJUSTMENT`: set exact stock
- `ORDER_CREATED`: stock reduced by an order
- `ORDER_CANCELLED`: stock restored after order cancellation

Prescription-only products can be purchased only when the client has an active prescription for that product.

## Medical Records Notes

Medical records are tied to appointments. One appointment can have one medical record.

Doctors and admins can:

- create medical records for valid appointments;
- edit records they are allowed to manage;
- add prescriptions;
- upload files.

Prescriptions can be:

- custom text prescriptions using `title`;
- product-linked prescriptions using `productId`.

## Notifications

Notifications are stored in `NotificationLog`.

Supported notification types include:

- appointment confirmation;
- appointment cancellation;
- appointment reminder;
- vaccine reminder;
- follow-up reminder;
- order status update.

## Development Notes

- Keep backend business rules in `server/src/services`.
- Keep controllers thin.
- Keep route-level role protection, but also validate permissions in services.
- Use `client/src/api/axios.js` for frontend API calls.
- Add new sidebar links in `client/src/layouts/DashboardLayout.jsx`.
- Add new frontend routes in `client/src/routes/AppRoutes.jsx`.
- Add new backend modules to `server/src/app.js`.

## Verification

Frontend build:

```bash
npm.cmd --prefix client run build
```

Backend syntax checks can be done with:

```bash
node --check server/src/services/inventoryService.js
node --check server/src/controllers/inventoryController.js
node --check server/src/routes/inventoryRoutes.js
```
