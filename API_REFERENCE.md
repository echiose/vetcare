# VetCare API Reference

Base URL:

```txt
http://localhost:5000/api
```

Authentication:

Most endpoints require a JWT token:

```http
Authorization: Bearer <token>
```

Response format is usually:

```json
{
  "message": "Human readable message",
  "data": {}
}
```

Some newer inventory endpoints return:

```json
{
  "data": {}
}
```

Roles:

- `PUBLIC`: no token required
- `AUTH`: any authenticated user
- `ADMIN`
- `DOCTOR`
- `RECEPTION`
- `CLIENT`

Some endpoints are protected in services rather than directly in routes. Those are marked in the access column.

## Auth

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `POST` | `/auth/register` | `PUBLIC` | `{ "name": "Ivan", "email": "ivan@mail.com", "password": "123456", "phone": "...", "address": "..." }` | Registers a new client account and creates an owner profile. | JWT token and user data. |
| `POST` | `/auth/login` | `PUBLIC` | `{ "email": "admin@mail.com", "password": "123456" }` | Logs in user. | JWT token and user data. |
| `GET` | `/auth/me` | `AUTH` | None | Returns current authenticated user from token. | Current user with role/profile. |
| `PUT` | `/auth/me` | `AUTH` | `{ "name": "...", "phone": "...", "address": "...", "specialization": "...", "description": "..." }` | Updates current user's profile. Fields depend on role. | Updated user. |
| `PUT` | `/auth/me/password` | `AUTH` | `{ "currentPassword": "...", "newPassword": "..." }` | Updates current user's password. | Success message. |

## Users

All user endpoints require `ADMIN`.

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/users` | `ADMIN` | None | Gets all users. | List of users with profiles. |
| `GET` | `/users/:id` | `ADMIN` | None | Gets one user by id. | User object. |
| `POST` | `/users` | `ADMIN` | `{ "name": "...", "email": "...", "password": "...", "phone": "...", "role": "CLIENT", "address": "...", "specialization": "...", "description": "..." }` | Creates user. If role is client/doctor, creates matching profile data. | Created user. |
| `PUT` | `/users/:id` | `ADMIN` | `{ "name": "...", "email": "...", "phone": "...", "role": "DOCTOR", "address": "...", "specialization": "...", "description": "..." }` | Updates user and role-specific profile fields. | Updated user. |
| `PATCH` | `/users/:id/status` | `ADMIN` | `{ "isActive": true }` | Activates/deactivates a user. | Updated user. |

## Owners / Clients

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/owners` | `ADMIN`, `RECEPTION` | None | Gets all owner/client profiles with user info and pets. | Owner profile list. |

## Doctors

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/doctors` | `AUTH` | None | Gets all doctors. Used for appointments, clinic info, filters. | Doctor profile list. |

## Pets

Access is role-based inside `petService`.

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/pets` | `AUTH` | None | Gets pets visible to current user. Client sees own pets. Admin/reception can see broader list. Doctor access depends on appointment history. | Pet list. |
| `POST` | `/pets` | `ADMIN`, `RECEPTION`, `CLIENT` by service rules | `{ "ownerId": "...", "name": "Kiri", "species": "Cat", "breed": "British", "gender": "FEMALE", "birthDate": "2022-01-01", "notes": "..." }` | Creates pet. Client creates for self; admin/reception can set owner. | Created pet. |
| `GET` | `/pets/:id` | `AUTH`, owner/access checked | None | Gets one pet if user can access it. | Pet with related data. |
| `PUT` | `/pets/:id` | `ADMIN`, `RECEPTION`, owner client | `{ "name": "...", "species": "...", "breed": "...", "gender": "MALE", "birthDate": "...", "notes": "..." }` | Updates pet. | Updated pet. |
| `DELETE` | `/pets/:id` | `ADMIN`, `RECEPTION`, owner client | None | Deletes pet if allowed. | Success message/result. |
| `POST` | `/pets/:id/vaccinations` | `ADMIN`, `DOCTOR`, allowed roles by service | `{ "vaccineName": "Rabies", "dateGiven": "2026-06-11", "nextDueDate": "2027-06-11", "notes": "..." }` | Adds vaccination record. | Created vaccination. |
| `POST` | `/pets/:id/allergies` | `ADMIN`, `DOCTOR`, allowed roles by service | `{ "name": "Chicken", "notes": "..." }` | Adds allergy record. | Created allergy. |

## Appointments

All appointment endpoints require authentication. Access and filtering are role-based in `appointmentService`.

| Method | Endpoint | Access | Body / Query | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/appointments` | `AUTH` | Query optional: `status`, `from`, `to`, `doctorId`, `serviceId`, `roomId` | Gets appointments visible to current user. | Appointment list. |
| `GET` | `/appointments/free-slots` | `AUTH` | Query: `doctorId`, `serviceId`, `date`, optional `roomId`, `limit` | Calculates available appointment slots. | Free slot list. |
| `POST` | `/appointments` | `ADMIN`, `RECEPTION`, `CLIENT` by service rules | `{ "petId": "...", "doctorId": "...", "roomId": "...", "serviceId": "...", "startTime": "2026-06-11T10:00:00.000Z", "reason": "..." }` | Creates appointment, checks doctor/room availability and prevents double booking. | Created appointment or alternative slots on error. |
| `GET` | `/appointments/:id` | `AUTH`, access checked | None | Gets appointment by id. | Appointment object. |
| `PUT` | `/appointments/:id` | `ADMIN`, `RECEPTION`, owner/client depending rules | `{ "petId": "...", "doctorId": "...", "roomId": "...", "serviceId": "...", "startTime": "...", "reason": "..." }` | Updates/reschedules appointment and checks conflicts. | Updated appointment. |
| `PATCH` | `/appointments/:id/status` | `ADMIN`, `RECEPTION`, `DOCTOR` depending status/action | `{ "status": "CONFIRMED", "roomId": "...", "cancellationReason": "..." }` | Changes appointment status. Confirmation may require room. Cancellation may send notification. | Updated appointment. |
| `DELETE` | `/appointments/:id` | `AUTH`, access checked | `{ "cancellationReason": "..." }` | Cancels appointment. | Cancelled appointment. |

## Medical Records

All endpoints require authentication. Access is enforced in `medicalRecordService`.

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/medical-records/pet/:petId/timeline` | `ADMIN`, owner `CLIENT`, accessible `DOCTOR` | None | Gets pet appointment timeline including medical records, prescriptions, attachments. | Timeline list. |
| `GET` | `/medical-records/pet/:petId` | `ADMIN`, owner `CLIENT`, accessible `DOCTOR` | None | Gets medical records for a pet. | Medical record list. |
| `POST` | `/medical-records` | `ADMIN`, `DOCTOR` | `{ "appointmentId": "...", "diagnosis": "...", "treatment": "...", "recommendations": "...", "followUpRequired": true, "followUpDate": "2026-07-01" }` | Creates medical record for appointment without one. Doctor can only create for own appointment. | Created medical record. |
| `GET` | `/medical-records/:id` | `ADMIN`, owner `CLIENT`, accessible `DOCTOR` | None | Gets one medical record. | Medical record object. |
| `PUT` | `/medical-records/:id` | `ADMIN`, doctor who owns record | `{ "diagnosis": "...", "treatment": "...", "recommendations": "...", "followUpRequired": false, "followUpDate": null }` | Updates medical record. | Updated medical record. |
| `POST` | `/medical-records/:id/prescriptions` | `ADMIN`, doctor who owns record | `{ "productId": "...", "title": "Custom medicine", "dosage": "1 tablet/day", "instructions": "...", "validUntil": "2026-12-31" }` | Adds prescription. Can use `productId` or custom `title`. | Created prescription. |
| `POST` | `/medical-records/:id/attachments` | `ADMIN`, doctor who owns record | `multipart/form-data`, field: `files` | Uploads PDF/JPG/PNG attachments to a medical record. Max count enforced by service. | Attachment list. |

Prescription notes:

- If `productId` is provided, backend validates product exists and is active.
- If no `productId`, `title` is required.
- Frontend currently shows only active products with `stock > 0` for prescription product search.

## Inventory: Categories

All inventory endpoints require authentication. Admin-only actions are checked in `inventoryService`.

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/inventory/categories` | `AUTH` | None | Gets product categories. Includes product count. | Category list. |
| `POST` | `/inventory/categories` | `ADMIN` | `{ "name": "Food", "description": "Pet food and diets" }` | Creates product category. | Created category. |
| `PUT` | `/inventory/categories/:id` | `ADMIN` | `{ "name": "Medicine", "description": "Clinic medicines" }` | Updates category. | Updated category. |

## Inventory: Products and Stock

| Method | Endpoint | Access | Body / Query | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/inventory/products` | `AUTH` | Query optional: `search`, `categoryId`, `status=ACTIVE/INACTIVE`, `prescription=required/regular` | Gets products. Non-admin users receive active products only. Client products include `canBuy` and `prescriptionAvailable`. | Product list. |
| `POST` | `/inventory/products` | `ADMIN` | `{ "categoryId": "...", "name": "Food", "description": "...", "price": 12.50, "stock": 10, "isActive": true, "requiresPrescription": false }` | Creates product. Initial stock creates `IN` stock movement. | Created product. |
| `PUT` | `/inventory/products/:id` | `ADMIN` | `{ "categoryId": "...", "name": "...", "description": "...", "price": 15.00, "isActive": true, "requiresPrescription": true }` | Updates product fields except stock. | Updated product. |
| `PATCH` | `/inventory/products/:id/status` | `ADMIN` | None | Toggles product active/inactive. | Updated product. |
| `POST` | `/inventory/products/:id/stock` | `ADMIN` | `{ "type": "IN", "quantity": 5, "reason": "New delivery" }` | Adjusts stock and creates stock movement. Types: `IN`, `OUT`, `ADJUSTMENT`. | Updated product. |
| `GET` | `/inventory/stock-movements` | `ADMIN` | Query optional: `productId` | Gets recent stock movement history. | Stock movement list. |

Stock movement body examples:

```json
{ "type": "IN", "quantity": 10, "reason": "New delivery" }
```

```json
{ "type": "OUT", "quantity": 2, "reason": "Damaged item" }
```

```json
{ "type": "ADJUSTMENT", "quantity": 25, "reason": "Inventory correction" }
```

## Inventory: Cart

Cart endpoints are client-only in service logic.

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/inventory/cart` | `CLIENT` | None | Gets or creates current client's cart. | Cart with items/products. |
| `POST` | `/inventory/cart/items` | `CLIENT` | `{ "productId": "...", "quantity": 1 }` | Adds product to cart or increases quantity. Validates stock and prescription-only rules. | Cart item. |
| `PATCH` | `/inventory/cart/items/:id` | `CLIENT` | `{ "quantity": 3 }` | Updates cart item quantity. | Updated cart item. |
| `DELETE` | `/inventory/cart/items/:id` | `CLIENT` | None | Removes item from current client's cart. | Success message. |

## Inventory: Orders

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/inventory/orders` | `ADMIN`, `CLIENT` | None | Admin gets all orders. Client gets own orders. | Order list with owner and items. |
| `POST` | `/inventory/orders` | `ADMIN` | `{ "ownerId": "...", "items": [{ "productId": "...", "quantity": 2 }] }` | Admin manually creates order for selected client. Validates stock and prescription-only rules, decrements stock, creates `ORDER_CREATED` movements. | Created order. |
| `POST` | `/inventory/orders/from-cart` | `CLIENT` | None | Creates order from current client's cart. Validates stock/prescriptions, decrements stock, clears cart. | Created order. |
| `PATCH` | `/inventory/orders/:id/status` | `ADMIN` | `{ "status": "PROCESSING" }` | Updates order status and sends order status notification. If cancelled, restores stock and creates `ORDER_CANCELLED` movements. | Updated order. |

Allowed order statuses:

```txt
NEW
PROCESSING
HANDED
DELIVERED
CANCELLED
```

## Clinic Services

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/clinic-services` | `AUTH` | None | Gets clinic services. | Service list. |
| `POST` | `/clinic-services` | `ADMIN` | `{ "name": "General examination", "description": "...", "durationMinutes": 30, "price": 40 }` | Creates clinic service. | Created service. |
| `PUT` | `/clinic-services/:id` | `ADMIN` | `{ "name": "...", "description": "...", "durationMinutes": 45, "price": 60 }` | Updates service. | Updated service. |
| `PATCH` | `/clinic-services/:id/status` | `ADMIN` | None | Toggles active/inactive. | Updated service. |

## Rooms

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/rooms` | `AUTH` | None | Gets rooms. | Room list. |
| `POST` | `/rooms` | `ADMIN` | `{ "name": "Exam Room 1", "description": "..." }` | Creates room. | Created room. |
| `PUT` | `/rooms/:id` | `ADMIN` | `{ "name": "Room A", "description": "..." }` | Updates room. | Updated room. |
| `PATCH` | `/rooms/:id/status` | `ADMIN` | None | Toggles room active/inactive. | Updated room. |

## Clinic Settings

Routes are protected, but service should be considered admin-edit for updates.

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/clinic-settings` | `AUTH` | None | Gets clinic settings: name, email, phone, address, work hours, slot length. | Settings object. |
| `PUT` | `/clinic-settings` | `ADMIN` by service expectation | `{ "clinicName": "VetCare", "clinicEmail": "...", "supportEmail": "...", "phone": "...", "address": "...", "workStartHour": 9, "workEndHour": 17, "appointmentSlotMinutes": 30 }` | Updates clinic settings. | Updated settings. |

## Notifications

| Method | Endpoint | Access | Body | What It Does | Returns |
|---|---|---:|---|---|---|
| `GET` | `/notifications/my` | `CLIENT` primarily, any auth returns own if owner profile exists | None | Gets current client's notifications. | Notification list. |
| `GET` | `/notifications` | `ADMIN` | None | Gets all notification logs. | Notification list. |
| `POST` | `/notifications/test-email` | `ADMIN` | `{ "email": "test@mail.com" }` | Sends/attempts test email. | Email result/log. |

## Response and Error Notes

Successful responses usually use:

```json
{
  "message": "Something succeeded",
  "data": {}
}
```

Inventory endpoints often use:

```json
{
  "data": {}
}
```

Errors usually use:

```json
{
  "message": "Error description"
}
```

Appointment create/update may also include:

```json
{
  "message": "Requested slot is not available",
  "alternativeSlots": []
}
```

## Access Summary By Module

| Module | Admin | Doctor | Reception | Client |
|---|---:|---:|---:|---:|
| Auth profile | Yes | Yes | Yes | Yes |
| Users | Yes | No | No | No |
| Owners | Yes | No | Yes | No |
| Doctors list | Yes | Yes | Yes | Yes |
| Pets | Yes | Limited | Yes | Own pets |
| Appointments | Yes | Own/assigned | Yes | Own |
| Medical records | Yes | Own manage, shared read | No/limited | Own pet read |
| Services | Manage | Read | Read | Read |
| Rooms | Manage | Read | Read | Read |
| Clinic settings | Manage | Read | Read | Read |
| Notifications | All | No | No | Own |
| Inventory products | Manage | Read if authenticated | Read if authenticated | Shop read |
| Cart | No | No | No | Own |
| Orders | All/manage | No | No | Own |
