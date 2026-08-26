# Bhumi Code for Good API Shared Document

This document is the shared frontend/backend reference for the Bhumi Code for Good API.

Each endpoint is documented with:

- **Endpoint**
- **Method**
- **Authentication**
- **Request**
- **Response**
- **Frontend usage**

## 1. Base Configuration

| Setting | Value |
|---|---|
| Development base URL | `http://localhost:5000` |
| API prefix | `/api` |
| Swagger UI | `http://localhost:5000/api-docs/` |
| Content type | `application/json` for JSON request bodies |
| Authentication header | `Authorization: Bearer <JWT>` |

The frontend should store the JWT returned by login and send it only to protected endpoints. The backend obtains the current user from the JWT. Do not send `userId` for current-user or volunteer operations.

### Shared frontend helper

```js
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

async function apiRequest(path, options = {}) {
    const token = localStorage.getItem("token");
    const headers = {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
    };

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}
```

Use `encodeURIComponent(id)` for IDs and query values when constructing URLs.

## 2. Authentication Rules

| Authentication value | Meaning |
|---|---|
| Public | No JWT required |
| Bearer JWT | Send `Authorization: Bearer <JWT>` |
| Admin Bearer JWT | Send a JWT whose decoded role is `admin` |

Common authentication failures:

```json
{
  "success": false,
  "message": "Not authorized. No token provided."
}
```

or:

```json
{
  "success": false,
  "message": "Invalid or expired token"
}
```

Admin authorization failure:

```json
{
  "success": false,
  "message": "Access denied. Admin only."
}
```

## 3. Data Models

### User

```json
{
  "_id": "MongoDB ObjectId",
  "name": "Asha Sharma",
  "age": 25,
  "role": "user",
  "phone": "9876543210",
  "email": "asha@example.com"
}
```

`password` exists in the database model but is not returned in normal user responses or volunteer lists.

### Event

```json
{
  "_id": "MongoDB ObjectId",
  "eventName": "Community Food Drive",
  "description": "Food distribution for local families.",
  "date": "2026-09-01T00:00:00.000Z",
  "location": "Pune",
  "status": "upcoming",
  "eventImage": "https://example.com/event.jpg",
  "beneficiaries": 100,
  "requiredFunds": 50000,
  "allocatedFunds": 0,
  "fundsUsed": 0,
  "fundUsageDetails": "No funds have been used yet.",
  "volunteersEnabled": false,
  "volunteersNeeded": 0
}
```

Event statuses are `upcoming`, `ongoing`, `completed`, and `cancelled`.

### Donation

```json
{
  "_id": "MongoDB ObjectId",
  "donorId": "MongoDB ObjectId or populated user",
  "eventId": "MongoDB ObjectId or null",
  "amount": 1000,
  "paymentStatus": "pending",
  "paymentMethod": "UPI",
  "transactionId": null,
  "isAnonymous": false,
  "donationDate": "2026-08-21T10:00:00.000Z"
}
```

Payment statuses are `pending`, `successful`, and `failed`. Payment methods are `UPI`, `Card`, `Net Banking`, and `Wallet`.

### Feedback

```json
{
  "_id": "MongoDB ObjectId",
  "userId": "MongoDB ObjectId or null",
  "eventId": "MongoDB ObjectId or null",
  "overallRating": 5,
  "organizationRating": 5,
  "impactRating": 4,
  "whatWentWell": "The activity was well organized.",
  "whatCouldBeImproved": "Add more collection points.",
  "createdAt": "2026-08-21T10:00:00.000Z"
}
```

### Volunteer registration

```json
{
  "_id": "MongoDB ObjectId",
  "userId": "MongoDB ObjectId",
  "eventId": "MongoDB ObjectId",
  "joinedAt": "2026-08-21T10:00:00.000Z",
  "status": "registered"
}
```

Volunteer statuses are `registered` and `cancelled`.

## 4. Auth Endpoints

### Register

| Field | Value |
|---|---|
| Endpoint | `/api/auth/register` |
| Method | `POST` |
| Authentication | Public |
| Request | JSON body: `name`, `age`, `phone`, `email`, `password` |
| Response | `201` with `success`, `message`, and public `user`; `400` for duplicate user or validation failure; `500` for registration failure |
| Frontend usage | Use on the sign-up form. On success, redirect to login; this endpoint does not return a JWT. |

Request:

```json
{
  "name": "Asha Sharma",
  "age": 25,
  "phone": "9876543210",
  "email": "asha@example.com",
  "password": "secret123"
}
```

Success response:

```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": "MongoDB ObjectId",
    "name": "Asha Sharma",
    "age": 25,
    "phone": "9876543210",
    "email": "asha@example.com",
    "role": "user"
  }
}
```

Frontend example:

```js
await apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(formValues),
});
```

### Login

| Field | Value |
|---|---|
| Endpoint | `/api/auth/login` |
| Method | `POST` |
| Authentication | Public |
| Request | JSON body: `email`, `password` |
| Response | `200` with `success`, `message`, `token`, and public `user`; `400` for invalid credentials or validation failure; `500` for login failure |
| Frontend usage | Store `token` after success, then include it as a Bearer token for protected requests. Use `user.role` to select the user or admin experience. |

Request:

```json
{
  "email": "asha@example.com",
  "password": "secret123"
}
```

Success response:

```json
{
  "success": true,
  "message": "Login successful",
  "token": "JWT token",
  "user": {
    "id": "MongoDB ObjectId",
    "name": "Asha Sharma",
    "age": 25,
    "phone": "9876543210",
    "email": "asha@example.com",
    "role": "user"
  }
}
```

Frontend example:

```js
const data = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
});
localStorage.setItem("token", data.token);
```

### Get current user

| Field | Value |
|---|---|
| Endpoint | `/api/auth/me` |
| Method | `GET` |
| Authentication | Bearer JWT |
| Request | No body. User identity comes from the JWT. |
| Response | `200` with `{ success, user }`; `401` for invalid JWT; `404` if the user no longer exists; `500` on fetch failure |
| Frontend usage | Call after app startup or login to restore the current session. |

```js
const data = await apiRequest("/api/auth/me");
setCurrentUser(data.user);
```

### Update current user

| Field | Value |
|---|---|
| Endpoint | `/api/auth/me` |
| Method | `PUT` |
| Authentication | Bearer JWT |
| Request | JSON body may contain `name`, `age`, and `phone`. Do not send `userId`. |
| Response | `200` with `{ success, message, user }`; `400` for update failure; `401` for invalid JWT; `404` if the user no longer exists |
| Frontend usage | Submit the profile form and replace the local user object with `data.user`. |

```js
const data = await apiRequest("/api/auth/me", {
    method: "PUT",
    body: JSON.stringify({ name, age, phone }),
});
setCurrentUser(data.user);
```

## 5. Event Endpoints

### List events

| Field | Value |
|---|---|
| Endpoint | `/api/events` |
| Method | `GET` |
| Authentication | Public |
| Request | Query parameters: `page` default `1`, `limit` default `10` and maximum `20`, optional `search`, optional `location` |
| Response | `200` with pagination and `events`; `500` on fetch failure |
| Frontend usage | Use for the event list, search, location filtering, and pagination. |

Response:

```json
{
  "success": true,
  "page": 1,
  "limit": 10,
  "totalEvents": 25,
  "totalPages": 3,
  "events": [/* Event objects */]
}
```

```js
const query = new URLSearchParams({ page: 1, limit: 10, search: "food" });
const data = await apiRequest(`/api/events?${query}`);
setEvents(data.events);
```

### Featured events

| Field | Value |
|---|---|
| Endpoint | `/api/events/featured` |
| Method | `GET` |
| Authentication | Public |
| Request | Optional query parameter `limit`; minimum `1`, maximum `10`, default `6` |
| Response | `200` with an array of Event objects; `500` on fetch failure |
| Frontend usage | Use for the home page or featured-events section. |

```js
const events = await apiRequest("/api/events/featured?limit=6");
```

### Get event by ID

| Field | Value |
|---|---|
| Endpoint | `/api/events/:id` |
| Method | `GET` |
| Authentication | Public |
| Request | URL parameter `id` |
| Response | `200` with `{ success, event }`, including calculated `remainingFunds`; `400` invalid ID; `404` not found; `500` fetch failure |
| Frontend usage | Use when opening an event detail page. |

```js
const data = await apiRequest(`/api/events/${encodeURIComponent(eventId)}`);
setEvent(data.event);
```

### Get event details

| Field | Value |
|---|---|
| Endpoint | `/api/events/:id/details` |
| Method | `GET` |
| Authentication | Public |
| Request | URL parameter `id` |
| Response | `200` with `event`, `ratings`, `recentFeedback`, and `volunteering`; `404` if missing; `500` on failure |
| Frontend usage | Use for the full event detail/transparency screen, including ratings, recent feedback, and volunteer capacity. |

The added volunteering section is:

```json
{
  "volunteering": {
    "enabled": true,
    "volunteersNeeded": 20,
    "volunteersJoined": 14,
    "remainingSlots": 6
  }
}
```

When disabled, all volunteering values are `0` and `enabled` is `false`.

### Create event

| Field | Value |
|---|---|
| Endpoint | `/api/events` |
| Method | `POST` |
| Authentication | Admin Bearer JWT |
| Request | JSON body: `eventName`, `description`, `date`, `location`, `eventImage`, `beneficiaries`, `requiredFunds`; optional `status`, `volunteersEnabled`, `volunteersNeeded` |
| Response | `201` with `{ success, message, event }`; `400` for validation or create failure; `401`/`403` for authentication or authorization failure |
| Frontend usage | Use from the admin event-creation form. Send volunteer fields only when configuring volunteering. |

Volunteer configuration example:

```json
{
  "eventName": "Community Food Drive",
  "description": "Food distribution for local families.",
  "date": "2026-09-01",
  "location": "Pune",
  "eventImage": "https://example.com/event.jpg",
  "beneficiaries": 100,
  "requiredFunds": 50000,
  "volunteersEnabled": true,
  "volunteersNeeded": 20
}
```

```js
const data = await apiRequest("/api/events", {
    method: "POST",
    body: JSON.stringify(eventForm),
});
```

### Update event

| Field | Value |
|---|---|
| Endpoint | `/api/events/:id` |
| Method | `PUT` |
| Authentication | Admin Bearer JWT |
| Request | URL parameter `id`; JSON body may contain existing event fields plus optional `volunteersEnabled` and `volunteersNeeded`; at least one field is required |
| Response | `200` with `{ success, message, event }`; `400` validation/update failure; `401`/`403` auth failure; `404` if missing |
| Frontend usage | Use for admin event editing and enabling/disabling volunteering. |

```js
await apiRequest(`/api/events/${eventId}`, {
    method: "PUT",
    body: JSON.stringify({
        volunteersEnabled: true,
        volunteersNeeded: 20,
    }),
});
```

### Update event funds

| Field | Value |
|---|---|
| Endpoint | `/api/events/:id/funds` |
| Method | `PUT` |
| Authentication | Admin Bearer JWT |
| Request | JSON body may contain `requiredFunds`, `allocatedFunds`, `fundsUsed`, and `fundUsageDetails`; at least one field is required |
| Response | `200` with updated event; `400` for invalid funds; `401`/`403` for auth failure; `404` if missing; `500` on calculation/update failure |
| Frontend usage | Use only from the admin fund-management screen. |

```js
await apiRequest(`/api/events/${eventId}/funds`, {
    method: "PUT",
    body: JSON.stringify({ allocatedFunds, fundsUsed, fundUsageDetails }),
});
```

### Delete event

| Field | Value |
|---|---|
| Endpoint | `/api/events/:id` |
| Method | `DELETE` |
| Authentication | Admin Bearer JWT |
| Request | URL parameter `id`; no body |
| Response | `200` with success message; `401`/`403` for auth failure; `404` if missing; `500` on failure |
| Frontend usage | Ask for confirmation, then remove the event from the admin list after success. |

```js
await apiRequest(`/api/events/${eventId}`, { method: "DELETE" });
```

### View event volunteers

| Field | Value |
|---|---|
| Endpoint | `/api/events/:eventId/volunteers` |
| Method | `GET` |
| Authentication | Admin Bearer JWT |
| Request | URL parameter `eventId`; no body |
| Response | `200` with event information, `volunteersNeeded`, `volunteersJoined`, `remainingSlots`, and volunteer list; `400` invalid ID; `401`/`403` auth failure; `404` if missing; `500` on failure |
| Frontend usage | Use on the admin volunteer-management screen. The list includes name, email, phone, joined date, and registration status, but never password. |

Response:

```json
{
  "success": true,
  "event": {
    "_id": "MongoDB ObjectId",
    "eventName": "Community Food Drive",
    "date": "2026-09-01T00:00:00.000Z",
    "location": "Pune",
    "status": "upcoming",
    "volunteersEnabled": true,
    "volunteersNeeded": 20
  },
  "volunteersNeeded": 20,
  "volunteersJoined": 14,
  "remainingSlots": 6,
  "volunteers": [
    {
      "id": "MongoDB ObjectId",
      "name": "Asha Sharma",
      "email": "asha@example.com",
      "phone": "9876543210",
      "joinedAt": "2026-08-21T10:00:00.000Z",
      "status": "registered"
    }
  ]
}
```

## 6. Donation Endpoints

### Create donation

| Field | Value |
|---|---|
| Endpoint | `/api/donations` |
| Method | `POST` |
| Authentication | Bearer JWT |
| Request | JSON body: required `amount`; optional `eventId`, `paymentMethod`, `transactionId`, and `isAnonymous`; `donorId` and `paymentStatus` are never accepted from the client |
| Response | `201` with `{ success, message, donation }`; `400` for validation/create failure; `401` for invalid JWT |
| Frontend usage | Use from the general or event-specific donation form. Send `eventId` only for an event donation. The backend verifies the event, derives `donorId` from the JWT, and records every new donation as `pending`. |

Request:

```json
{
  "eventId": "optional Event ObjectId",
  "amount": 1000,
  "paymentMethod": "UPI",
  "transactionId": "optional payment reference",
  "isAnonymous": false
}
```

`eventId` must refer to an existing Event. `paymentMethod` is optional and currently supports `UPI`, `Card`, `Net Banking`, or `Wallet`. The backend does not automatically change `Event.requiredFunds`, `Event.allocatedFunds`, or `Event.fundsUsed` when a donation is created.

```js
const data = await apiRequest("/api/donations", {
    method: "POST",
  body: JSON.stringify({
    ...(eventId ? { eventId } : {}),
    amount: Number(amount),
    paymentMethod: "UPI",
    transactionId,
    isAnonymous: false,
  }),
});
```

### Get all donations

| Field | Value |
|---|---|
| Endpoint | `/api/donations` |
| Method | `GET` |
| Authentication | Public in the current route configuration |
| Request | No body or query parameters |
| Response | `200` with `{ success, count, donations }`; `500` on failure |
| Frontend usage | Use only where the application intentionally displays the public donation collection. |

```js
const data = await apiRequest("/api/donations");
```

### Get my donations

| Field | Value |
|---|---|
| Endpoint | `/api/donations/me` |
| Method | `GET` |
| Authentication | Bearer JWT |
| Request | No body. The user comes from the JWT. |
| Response | `200` with `{ success, count, donations }`; event-specific donations include populated non-sensitive event information in `eventId`; general donations keep `eventId` as `null`; `401` for invalid JWT; `500` on failure |
| Frontend usage | Use for the signed-in user’s donation history. Render `donation.eventId.eventName` when populated, and label a `null` event ID as a general Bhumi donation. |

```js
const data = await apiRequest("/api/donations/me");
setDonations(data.donations);
```

Example event-specific donation returned by `/api/donations/me`:

```json
{
  "eventId": {
    "_id": "Event ObjectId",
    "eventName": "Community Food Drive",
    "description": "Food distribution for local families.",
    "date": "2026-09-01T00:00:00.000Z",
    "location": "Pune",
    "status": "upcoming",
    "eventImage": "https://example.com/event.jpg"
  }
}
```

### Get donations for a user

| Field | Value |
|---|---|
| Endpoint | `/api/donations/user/:id` |
| Method | `GET` |
| Authentication | Public in the current route configuration |
| Request | URL parameter `id` |
| Response | `200` with `{ success, count, donations }`; `500` on failure |
| Frontend usage | Use only for a user ID the current product flow is allowed to expose. Prefer `/api/donations/me` for the current user. |

### Get donation by ID

| Field | Value |
|---|---|
| Endpoint | `/api/donations/:id` |
| Method | `GET` |
| Authentication | Public in the current route configuration |
| Request | URL parameter `id` |
| Response | `200` with `{ success, donation }`; `404` if missing; `500` on failure |
| Frontend usage | Use for a donation detail view. |

### Get pending donations

| Field | Value |
|---|---|
| Endpoint | `/api/donations/pending` |
| Method | `GET` |
| Authentication | Admin Bearer JWT |
| Request | No body |
| Response | `200` with `{ success, count, donations }`; `401`/`403` for auth failure; `500` on failure |
| Frontend usage | Use on the admin payment-review screen. |

### Get successful donations

| Field | Value |
|---|---|
| Endpoint | `/api/donations/successful` |
| Method | `GET` |
| Authentication | Admin Bearer JWT |
| Request | No body |
| Response | `200` with `{ success, count, donations }`; `401`/`403` for auth failure; `500` on failure |
| Frontend usage | Use for the admin successful-donations report. |

### Get failed donations

| Field | Value |
|---|---|
| Endpoint | `/api/donations/failed` |
| Method | `GET` |
| Authentication | Admin Bearer JWT |
| Request | No body |
| Response | `200` with `{ success, count, donations }`; `401`/`403` for auth failure; `500` on failure |
| Frontend usage | Use for the admin failed-donations report. |

### Get total funds

| Field | Value |
|---|---|
| Endpoint | `/api/donations/funds/total` |
| Method | `GET` |
| Authentication | Public in the current route configuration |
| Request | No body |
| Response | `200` with `{ success, totalFundsReceived }`; `500` on calculation failure |
| Frontend usage | Use for a public impact statistic only if the product intends to expose it. |

### Get funds summary

| Field | Value |
|---|---|
| Endpoint | `/api/donations/funds/summary` |
| Method | `GET` |
| Authentication | Public in the current route configuration |
| Request | No body |
| Response | `200` with totals; `500` on failure |
| Frontend usage | Use for fund transparency dashboards. |

Response fields:

```json
{
  "success": true,
  "totalFundsReceived": 100000,
  "totalAllocatedFunds": 60000,
  "totalFundsUsed": 25000,
  "unallocatedFunds": 40000,
  "totalRemainingAllocatedFunds": 35000
}
```

### Update donation status

| Field | Value |
|---|---|
| Endpoint | `/api/donations/:id/status` |
| Method | `PUT` |
| Authentication | Admin Bearer JWT |
| Request | URL parameter `id`; JSON body `{ "paymentStatus": "successful" }` or `{ "paymentStatus": "failed" }` |
| Response | `200` with updated donation; `400` for invalid status; `401`/`403` for auth failure; `404` if missing; `500` on failure |
| Frontend usage | Use from the admin payment-status controls after the payment result is known. |

```js
await apiRequest(`/api/donations/${donationId}/status`, {
    method: "PUT",
    body: JSON.stringify({ paymentStatus: "successful" }),
});
```

## 7. Feedback Endpoints

### Submit feedback

| Field | Value |
|---|---|
| Endpoint | `/api/feedback` |
| Method | `POST` |
| Authentication | Bearer JWT |
| Request | JSON body: optional `eventId`, required integer ratings `overallRating`, `organizationRating`, `impactRating` from `1` to `5`, required `whatWentWell`, and required `whatCouldBeImproved` |
| Response | `201` with `{ success, message, feedback }`; `400` for validation/create failure; `401` for invalid JWT |
| Frontend usage | Use after an event or general experience. Omit `eventId` for general feedback. |

```js
await apiRequest("/api/feedback", {
    method: "POST",
    body: JSON.stringify({
        eventId,
        overallRating: 5,
        organizationRating: 5,
        impactRating: 4,
        whatWentWell: "The activity was well organized.",
        whatCouldBeImproved: "Add more collection points.",
    }),
});
```

### Get all feedback

| Field | Value |
|---|---|
| Endpoint | `/api/feedback` |
| Method | `GET` |
| Authentication | Public in the current route configuration |
| Request | No body |
| Response | `200` with `{ success, count, feedback }`; `500` on failure |
| Frontend usage | Use for an overall feedback view. |

### Get general feedback

| Field | Value |
|---|---|
| Endpoint | `/api/feedback/general` |
| Method | `GET` |
| Authentication | Public |
| Request | No body |
| Response | `200` with `{ success, count, feedback }`; `500` on failure |
| Frontend usage | Use for feedback not linked to an event. |

### Get event feedback

| Field | Value |
|---|---|
| Endpoint | `/api/feedback/event/:id` |
| Method | `GET` |
| Authentication | Public |
| Request | URL parameter `id` for the event |
| Response | `200` with `{ success, count, feedback }`; `500` on failure |
| Frontend usage | Use for the feedback list on an event detail page. |

```js
const data = await apiRequest(`/api/feedback/event/${eventId}`);
setFeedback(data.feedback);
```

### Get event feedback summary

| Field | Value |
|---|---|
| Endpoint | `/api/feedback/event/:id/summary` |
| Method | `GET` |
| Authentication | Public |
| Request | URL parameter `id` for the event |
| Response | `200` with feedback totals and averages; `500` on failure |
| Frontend usage | Use for rating cards or charts. |

Response:

```json
{
  "success": true,
  "totalFeedback": 12,
  "averageOverallRating": 4.5,
  "averageOrganizationRating": 4.7,
  "averageImpactRating": 4.2
}
```

## 8. Volunteer Endpoints

Volunteer registration uses the logged-in user from the JWT. The frontend must never send `userId`.

### Register for an event

| Field | Value |
|---|---|
| Endpoint | `/api/volunteers/events/:eventId` |
| Method | `POST` |
| Authentication | Bearer JWT; normal users and admins can technically use this route |
| Request | URL parameter `eventId`; no request body |
| Response | `201` with registration, event summary, and capacity; `400` when disabled, closed, full, or duplicate; `401` invalid JWT; `404` event missing; `500` on failure |
| Frontend usage | Show the button only when event details report `volunteering.enabled === true` and `remainingSlots > 0`. Refresh event details after success. |

Success response:

```json
{
  "success": true,
  "message": "Volunteer registration successful",
  "registration": {
    "_id": "MongoDB ObjectId",
    "userId": "MongoDB ObjectId",
    "eventId": "MongoDB ObjectId",
    "joinedAt": "2026-08-21T10:00:00.000Z",
    "status": "registered"
  },
  "event": {
    "id": "MongoDB ObjectId",
    "eventName": "Community Food Drive",
    "date": "2026-09-01T00:00:00.000Z",
    "location": "Pune"
  },
  "volunteersNeeded": 20,
  "volunteersJoined": 15,
  "remainingSlots": 5
}
```

```js
await apiRequest(`/api/volunteers/events/${eventId}`, {
    method: "POST",
});
```

### Cancel my registration

| Field | Value |
|---|---|
| Endpoint | `/api/volunteers/events/:eventId` |
| Method | `DELETE` |
| Authentication | Bearer JWT |
| Request | URL parameter `eventId`; no body; the backend uses the current JWT user |
| Response | `200` with cancelled registration and capacity; `404` if the current user has no active registration; `401` invalid JWT; `500` on failure |
| Frontend usage | Use for the current user’s cancel button. Never send another user’s ID. Refresh event details after success. |

```js
await apiRequest(`/api/volunteers/events/${eventId}`, {
    method: "DELETE",
});
```

### Get my volunteer registrations

| Field | Value |
|---|---|
| Endpoint | `/api/volunteers/me` |
| Method | `GET` |
| Authentication | Bearer JWT |
| Request | No body. The user comes from the JWT. |
| Response | `200` with `{ success, count, registrations }`; each registration includes populated event `eventName`, `date`, `location`, and `status`; `401` invalid JWT; `500` on failure |
| Frontend usage | Use for the signed-in user’s volunteer dashboard. Sort order is newest registration first. |

```js
const data = await apiRequest("/api/volunteers/me");
setRegistrations(data.registrations);
```

### View event volunteers

See [View event volunteers](#view-event-volunteers). This admin endpoint is grouped with event endpoints because its route is `/api/events/:eventId/volunteers`.

## 9. Admin Dashboard

### Get admin dashboard

| Field | Value |
|---|---|
| Endpoint | `/api/admin/dashboard` |
| Method | `GET` |
| Authentication | Admin Bearer JWT |
| Request | No body |
| Response | `200` with `{ success, dashboard }`; `401`/`403` for auth failure; `500` on failure |
| Frontend usage | Load the admin dashboard after confirming the logged-in user has role `admin`. |

Dashboard fields:

```json
{
  "success": true,
  "dashboard": {
    "totalUsers": 0,
    "totalEvents": 0,
    "activeEvents": 0,
    "totalFeedback": 0,
    "totalFundsReceived": 0,
    "totalAllocatedFunds": 0,
    "totalFundsUsed": 0,
    "unallocatedFunds": 0,
    "totalRemainingAllocatedFunds": 0,
    "pendingDonations": 0,
    "successfulDonations": 0,
    "failedDonations": 0,
    "totalBeneficiaries": 0,
    "upcomingEvents": 0,
    "averageOverallRating": 0
  }
}
```

```js
const data = await apiRequest("/api/admin/dashboard");
setDashboard(data.dashboard);
```

## 10. Frontend Status Handling

| Status | Frontend action |
|---|---|
| `200` | Read the returned data and update the view. |
| `201` | Treat the resource as created; update local state or navigate. |
| `400` | Show the backend `message` beside the form or action. |
| `401` | Clear the stored token and redirect to login. |
| `403` | Show an admin-only message or redirect away from the admin screen. |
| `404` | Show that the requested event, donation, user, or registration was not found. |
| `500` | Show a generic server/database error and allow retry. |

## 11. Endpoint Quick Reference

| Endpoint | Method | Authentication | Main frontend use |
|---|---:|---|---|
| `/api/auth/register` | POST | Public | Register account |
| `/api/auth/login` | POST | Public | Login and store JWT |
| `/api/auth/me` | GET | Bearer JWT | Restore session |
| `/api/auth/me` | PUT | Bearer JWT | Update profile |
| `/api/events` | GET | Public | List/search events |
| `/api/events/featured` | GET | Public | Featured events |
| `/api/events/:id` | GET | Public | Event summary |
| `/api/events/:id/details` | GET | Public | Full event details |
| `/api/events` | POST | Admin | Create event |
| `/api/events/:id` | PUT | Admin | Update event/volunteering |
| `/api/events/:id/funds` | PUT | Admin | Update funds |
| `/api/events/:id` | DELETE | Admin | Delete event |
| `/api/events/:eventId/volunteers` | GET | Admin | Manage event volunteers |
| `/api/donations` | POST | Bearer JWT | Record donation |
| `/api/donations` | GET | Public | List donations |
| `/api/donations/me` | GET | Bearer JWT | My donation history |
| `/api/donations/:id` | GET | Public | Donation details |
| `/api/donations/user/:id` | GET | Public | User donation history |
| `/api/donations/pending` | GET | Admin | Pending payment review |
| `/api/donations/successful` | GET | Admin | Successful report |
| `/api/donations/failed` | GET | Admin | Failed report |
| `/api/donations/funds/total` | GET | Public | Total funds statistic |
| `/api/donations/funds/summary` | GET | Public | Funds transparency |
| `/api/donations/:id/status` | PUT | Admin | Update payment status |
| `/api/feedback` | POST | Bearer JWT | Submit feedback |
| `/api/feedback` | GET | Public | All feedback |
| `/api/feedback/general` | GET | Public | General feedback |
| `/api/feedback/event/:id` | GET | Public | Event feedback |
| `/api/feedback/event/:id/summary` | GET | Public | Event ratings |
| `/api/volunteers/events/:eventId` | POST | Bearer JWT | Join event |
| `/api/volunteers/events/:eventId` | DELETE | Bearer JWT | Cancel own registration |
| `/api/volunteers/me` | GET | Bearer JWT | My volunteer registrations |
| `/api/admin/dashboard` | GET | Admin | Admin metrics |
