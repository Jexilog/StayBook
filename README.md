# StayBook: Hotel Reservation Management System

A REST API backend prototype for hotel room reservations and payments, built with NestJS, TypeORM and MySQL.

| Item | Details |
| --- | --- |
| **GitHub repository** | https://github.com/Jexilog/StayBook.git |
| **Video demonstration** | https://youtu.be/5oRHJmgFsJ8 |
| Course | ITEC 116 |
| Student | Justine Jeckho A. Avio |
| Section | BSIT 4B |
| Instructor | Mr. Vincent Dallego |

## Table of Contents

1. [Introduction](#1-introduction)
2. [Tech Stack](#2-tech-stack)
3. [Prerequisites](#3-prerequisites)
4. [Local Setup](#4-local-setup)
5. [Running the Application](#5-running-the-application)
6. [API Modules](#6-api-modules)
7. [How to Start the System](#7-how-to-start-the-system)
8. [Project Structure](#8-project-structure)
9. [Known Limitations](#9-known-limitations)

---

## 1. Introduction

StayBook lets customers book hotel rooms and submit payments, staff enter bookings and verify payments, and an admin manage rooms and staff accounts. It enforces role-based access and full payment, and confirms a booking once payment is verified. The project covers the backend only, with no user interface or online payment gateway.

---

## 2. Tech Stack

| Layer | Technology |
| --- | --- |
| Language | TypeScript on Node.js |
| Framework | NestJS |
| Database | MySQL |
| Data access | TypeORM |
| Authentication | JSON Web Token (JWT) with Passport |
| Password hashing | bcrypt |
| Validation | class-validator, class-transformer |
| Testing | Postman, unit test spec files (Vitest) |

---

## 3. Prerequisites

Install these before you start:

| Tool | Version | Used for |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 22 or newer (the project was built and tested on 22) | Running the API |
| npm | Comes with Node.js | Installing dependencies |
| [MySQL](https://dev.mysql.com/downloads/) | 8.x, running locally | Database |
| [Git](https://git-scm.com) | Any recent version | Cloning the repository |
| A MySQL client (MySQL Workbench, DBeaver or the `mysql` CLI) | Any | Creating the database and promoting the first admin |
| [Postman](https://www.postman.com/downloads/) | Optional | Testing the endpoints |

Check your versions:

```bash
node --version
npm --version
mysql --version
```

---

## 4. Local Setup

### Step 1: Clone the repository

```bash
git clone https://github.com/Jexilog/StayBook.git
cd StayBook
```

### Step 2: Install dependencies

```bash
npm install
```

### Step 3: Create the database

Open your MySQL client and create an empty database. The tables are created for you when the API first starts (see [Step 4](#step-4-tables-are-created-automatically)).

```sql
CREATE DATABASE StayBook CHARACTER SET utf8mb4;
```

### Step 4: Tables are created automatically

When `NODE_ENV` is not `production`, TypeORM creates and updates the six tables (`user`, `roomtype`, `room`, `reservation`, `reservationroom`, `payment`) from the entity files the first time the server starts. A production deployment should use migrations instead.

### Step 5: Create the first admin account

The system creates no admin automatically, so no admin credentials are kept in the code. Create one yourself, once:

1. Start the server (see [Running the Application](#5-running-the-application)).
2. Register a normal account with a strong password. Registering first makes sure the password is stored as a bcrypt hash.

   ```http
   POST http://localhost:3000/api/v1/auth/register
   Content-Type: application/json

   {
     "fullName": "System Admin",
     "email": "admin@example.com",
     "password": "<your-strong-password>"
   }
   ```

3. Promote it once in MySQL:

   ```sql
   USE StayBook;
   UPDATE `user` SET Role = 'Admin' WHERE Email = 'admin@example.com';
   ```

The role is read from the database on every request, so you do not need to log in again for the change to apply.

---

## 5. Running the Application

| Purpose | Command |
| --- | --- |
| Development with auto-reload (recommended) | `npm run start:dev` |
| Start once, no auto-reload | `npm run start` |
| Debug mode | `npm run start:debug` |
| Build for production | `npm run build` |
| Run the production build | `npm run start:prod` |
| Run unit tests | `npm run test` |
| Run tests in watch mode | `npm run test:watch` |
| Test coverage | `npm run test:cov` |
| Lint | `npm run lint` |
| Format code | `npm run format` |

**Base URL:** `http://localhost:3000/api/v1` (all routes use this prefix and exchange JSON).

**Check that it is running**

- The terminal shows the NestJS startup log and no errors.
- Open `http://localhost:3000/api/v1` in a browser or Postman. It should respond (`GET /` is the public health check).

**Sending a token.** After logging in, send the token on protected routes:

```
Authorization: Bearer <access_token>
```

---

## 6. API Modules

The backend is a single NestJS application split into feature modules. Each module has controllers (routes), services (business rules) and DTOs (input validation).

| Module | Responsibility |
| --- | --- |
| **Auth** | Registration, login, JWT strategy, guards and roles |
| **Users** | Accounts and roles |
| **RoomTypes** | Room categories, price and capacity |
| **Rooms** | Room records and status |
| **Reservations** | Bookings, room assignment, totals and date conflicts |
| **Payments** | Payment records, verification and booking confirmation |

### Roles and permissions

| Action | Customer | Staff | Admin |
| --- | --- | --- | --- |
| Register and log in | Yes | Yes | Log in only |
| Create a reservation | Own | For anyone | For anyone |
| Submit or record a payment | Own, saved as Pending | Yes | Yes |
| Verify, fail or refund a payment | No | Yes | Yes |
| Create customer accounts | No | Yes | Yes |
| Create staff or admin accounts | No | No | Yes |
| Create room types; add, edit, delete rooms | No | No | Yes |
| Change a user's role | No | No | Yes, except own |

Admins pass every Staff check. Services also check record ownership, so customers cannot access other people's bookings or payments.

### Endpoints

**Auth**

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/` | Public | Basic check that the API responds |
| POST | `/auth/register` | Public; Staff needs the staff code | Register an account |
| POST | `/auth/login` | Public | Get an access token |
| GET | `/auth/profile` | Logged in | Current user |

**Users**

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/users` | Staff, Admin | Create an account; only Admin creates Staff or Admin |
| GET | `/users?role=` | Staff, Admin | List users |
| GET | `/users/:userId` | Self, Staff, Admin | View a user |
| PATCH | `/users/:userId/role` | Admin | Change a role |

**Room types**

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/room-types` | Public | List room types |
| POST | `/room-types` | Admin | Create a room type |

**Rooms**

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/rooms?roomTypeId=&status=` | Public | List rooms |
| GET | `/rooms/:roomId` | Public | View a room |
| POST | `/rooms` | Admin | Add a room |
| PATCH | `/rooms/:roomId` | Admin | Edit a room |
| DELETE | `/rooms/:roomId` | Admin | Delete an unassigned room |

**Reservations**

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/reservations` | Logged in | Create a reservation |
| GET | `/reservations?userId=` | Own; Staff, Admin see all | List reservations |
| GET | `/reservations/:reservationId` | Owner, Staff, Admin | View a reservation |
| PUT | `/reservations/:reservationId` | Owner, Staff, Admin | Replace editable fields |
| PATCH | `/reservations/:reservationId` | Owner, Staff, Admin | Update; customers may only cancel |
| GET | `/reservations/:reservationId/reservation-rooms` | Owner, Staff, Admin | List assigned rooms |
| POST | `/reservation-rooms` | Owner, Staff, Admin | Assign a room |

**Payments**

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/payments?reservationId=` | Own; Staff, Admin see all | List payments |
| GET | `/payments/:paymentId` | Owner, Staff, Admin | View a payment |
| POST | `/payments` | Owner, Staff, Admin | Submit or record a payment |
| PATCH | `/payments/:paymentId` | Staff, Admin | Verify, fail or refund |

### Response format

Resource endpoints return:

```json
{ "success": true, "data": { } }
```

Authentication endpoints return their own fields, such as `access_token` and `user`. Every error has the same shape:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Insufficient amount. You must pay 7500.00",
  "errors": null,
  "timestamp": "2026-11-26T12:00:00.000Z"
}
```

### Status codes

| Code | Meaning |
| --- | --- |
| 200 | Successful read or update |
| 201 | Successful POST, including login |
| 204 | Room deleted |
| 400 | Invalid input or wrong amount |
| 401 | Missing or invalid token, or wrong password |
| 403 | Role or ownership not allowed |
| 404 | Record not found |
| 409 | Conflict, such as a duplicate or booked room |
| 500 | Unexpected server error |

### Business rules

- Check-out must be after check-in.
- A room cannot be booked twice for overlapping dates, or assigned while in *Maintenance*.
- The total amount is the sum of each assigned room's nightly rate multiplied by the number of nights.
- Payment must cover the whole balance; partial payments are rejected.
- Customers may cancel their own booking. *Cancelled* and *Completed* bookings cannot be edited.

### Payment flow

1. The customer creates a reservation (*Pending*).
2. A room is assigned and the total is calculated.
3. The customer pays the full amount (payment *Pending*).
4. Staff verify the payment (*Paid*).
5. The booking becomes *Confirmed* and the room *Occupied*.
6. Staff complete the stay and the room becomes *Available*, unless another confirmed booking holds it.

A payment recorded directly by staff is saved as *Paid* and skips step 4.

| Event | Booking | Room |
| --- | --- | --- |
| Full payment verified or recorded | Confirmed | Occupied |
| Paid payment refunded or failed | Pending | Available |
| Booking cancelled or completed | Cancelled or Completed | Available |

A room stays *Occupied* if another confirmed booking holds it. Rooms in *Maintenance* are never changed automatically.

---

## 7. How to Start the System

Follow these steps in order the first time you run the project.

**1. Start MySQL** and make sure the `StayBook` database exists ([Step 3](#step-3-create-the-database)).

**2. Install dependencies**

```bash
npm install
```

**3. Start the API**

```bash
npm run start:dev
```

Wait for the startup log with no errors. The tables are created on this first run.

**4. Create the admin** ([Local Setup, Step 5](#step-5-create-the-first-admin-account)): register an account, then promote it in MySQL. Then log in:

```http
POST /api/v1/auth/login
{ "email": "admin@example.com", "password": "<your-strong-password>" }
```

Copy the `access_token` from the response and use it as `Authorization: Bearer <access_token>`. The response should show `"role": "Admin"`.

**5. Admin sets up the hotel** (use the admin token)

Create a room type:

```http
POST /api/v1/room-types
{ "TypeName": "Deluxe", "Description": "A comfortable room", "PricePerNight": 2500, "Capacity": 2 }
```

Add a room (use the `RoomTypeID` returned above):

```http
POST /api/v1/rooms
{ "RoomNumber": "101", "RoomTypeID": 1, "Floor": 1 }
```

**6. Create a staff account** (optional). Register with the staff code from your `.env`:

```http
POST /api/v1/auth/register
{
  "fullName": "Staff Member",
  "email": "staff@example.com",
  "password": "<your-password>",
  "role": "Staff",
  "staffCode": "<STAFF_REGISTRATION_CODE>"
}
```

**7. A customer books and pays**

Register and log in as a customer, then:

```http
POST /api/v1/auth/register
{ "fullName": "Juan Dela Cruz", "email": "juan@example.com", "password": "<your-password>" }
```

```http
POST /api/v1/reservations
{ "CheckInDate": "2026-12-20", "CheckOutDate": "2026-12-23", "NumberOfGuests": 2 }
```

Assign a room (send numbers without quotes):

```http
POST /api/v1/reservation-rooms
{ "ReservationID": 1, "RoomID": 1 }
```

Check the total (`GET /reservations/1`): 3 nights at 2500 is 7500. Then pay the full amount:

```http
POST /api/v1/payments
{ "ReservationID": 1, "Amount": 7500, "PaymentMethod": "GCash", "TransactionReference": "GC-123456" }
```

An amount below the balance is rejected with `400`.

**8. Staff verify the payment** (use the staff token)

```http
PATCH /api/v1/payments/1
{ "PaymentStatus": "Paid" }
```

The booking is now *Confirmed* and the room *Occupied*.

**Testing with Postman.** Import the Postman collection from the repository and run it in order. Each request has an automated check, and the collection sets the tokens and IDs between requests for you.

### Troubleshooting

| Problem | Likely cause and fix |
| --- | --- |
| Server fails to start with a database error | MySQL is not running, or a `DB_*` value in `.env` is wrong, or the `StayBook` database does not exist |
| Server fails to start about `JWT_SECRET` | `JWT_SECRET` is missing from `.env` |
| `401 Unauthorized` | No token, an expired token (default one hour), or a wrong password. Log in again |
| `403 Forbidden` on a staff or admin route | The account does not have that role. Check the `Role` column in the `user` table |
| `400` with "property ... should not exist" | You sent a field the endpoint does not accept. Check the field names |
| Payment fails with `409` | The reservation has no room yet. Assign a room first |
| Port already in use | Another process uses port 3000. Change `PORT` in `.env` |
| Registered staff account shows as Customer | The `staffCode` was missing, or `role` was not set to `Staff` |

---

## 8. Project Structure

```
src/
  main.ts            app startup, prefix, validation, CORS
  app.module.ts      configuration and database connection
  auth/              login, registration, JWT, guards, roles
  users/             user accounts and roles
  room-types/        room categories
  rooms/             room management
  reservations/      bookings, room assignment, room status
  payments/          payments and verification
  entities/          TypeORM table definitions
  common/            error filter, decimal transformer
```

---

## 9. Known Limitations

- Anyone holding the staff code can register as Staff without an admin.
- CORS allows all origins when `CORS_ORIGIN` is not set.
- No login rate limiting or token revocation is configured.
- Payment, booking and room updates are not wrapped in one database transaction.
- Extending a paid booking raises the total but leaves it *Confirmed*.
- A room shows *Occupied* once paid, even before the check-in date.
- There is no payment gateway, so staff verify online payments manually.
- Tables are created by TypeORM synchronization outside production; production should use migrations.
