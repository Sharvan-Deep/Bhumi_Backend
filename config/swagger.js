const path = require("path");
const swaggerJSDoc = require("swagger-jsdoc");

const serverUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}`;

/**
 * @openapi
 * openapi: 3.0.3
 * info:
 *   title: Bhumi Code for Good API
 *   version: 1.0.0
 *   description: Bhumi NGO fundraising, events, donations, feedback, authentication and admin APIs
 * servers:
 *   - url: ${serverUrl}
 * tags:
 *   - name: Auth
 *   - name: Events
 *   - name: Donations
 *   - name: Feedback
 *   - name: Admin
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *       description: 'Authorization: Bearer <JWT>'
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         _id: { type: string, description: MongoDB ObjectId }
 *         name: { type: string }
 *         age: { type: integer }
 *         role: { type: string, enum: [user, admin] }
 *         accountStatus: { type: string, enum: [active, blocked] }
 *         phone: { type: string }
 *         email: { type: string, format: email }
 *         password: { type: string, writeOnly: true }
 *     Event:
 *       type: object
 *       properties:
 *         _id: { type: string, description: MongoDB ObjectId }
 *         eventName: { type: string }
 *         description: { type: string }
 *         date: { type: string, format: date-time }
 *         location: { type: string }
 *         status: { type: string, enum: [upcoming, ongoing, completed, cancelled] }
 *         eventImage: { type: string }
 *         beneficiaries: { type: integer, minimum: 0 }
 *         requiredFunds: { type: number, minimum: 0 }
 *         allocatedFunds: { type: number, minimum: 0 }
 *         fundsUsed: { type: number, minimum: 0 }
 *         fundUsageDetails: { type: string }
 *         remainingFunds: { type: number }
 *     Donation:
 *       type: object
 *       properties:
 *         _id: { type: string, description: MongoDB ObjectId }
 *         donorId:
 *           oneOf:
 *             - type: string
 *             - $ref: '#/components/schemas/User'
 *         eventId:
 *           oneOf:
 *             - type: string
 *             - type: object
 *               description: Populated event in GET /api/donations/me
 *           nullable: true
 *         amount: { type: number, minimum: 1 }
 *         paymentStatus: { type: string, enum: [pending, successful, failed] }
 *         paymentMethod: { type: string, enum: [UPI, Card, Net Banking, Wallet] }
 *         transactionId: { type: string, nullable: true }
 *         isAnonymous: { type: boolean }
 *         donationDate: { type: string, format: date-time }
 *     Feedback:
 *       type: object
 *       properties:
 *         _id: { type: string, description: MongoDB ObjectId }
 *         userId: { type: string, nullable: true, description: MongoDB ObjectId }
 *         eventId: { type: string, nullable: true, description: MongoDB ObjectId }
 *         overallRating: { type: integer, minimum: 1, maximum: 5 }
 *         organizationRating: { type: integer, minimum: 1, maximum: 5 }
 *         impactRating: { type: integer, minimum: 1, maximum: 5 }
 *         whatWentWell: { type: string }
 *         whatCouldBeImproved: { type: string }
 *         createdAt: { type: string, format: date-time }
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success: { type: boolean, example: false }
 *         message: { type: string }
 *         error: { type: string }
 *     SuccessMessage:
 *       type: object
 *       properties:
 *         success: { type: boolean }
 *         message: { type: string }
 *     IdParameter:
 *       name: id
 *       in: path
 *       required: true
 *       schema: { type: string, description: MongoDB ObjectId }
 *     RegisterRequest:
 *       type: object
 *       required: [name, age, phone, email, password]
 *       properties:
 *         name: { type: string, minLength: 2, maxLength: 50 }
 *         age: { type: integer, minimum: 1, maximum: 120 }
 *         phone: { type: string, pattern: '^[0-9]{10}$' }
 *         email: { type: string, format: email }
 *         password: { type: string, minLength: 6 }
 *     LoginRequest:
 *       type: object
 *       required: [email, password]
 *       properties:
 *         email: { type: string, format: email }
 *         password: { type: string, minLength: 6 }
 *     UpdateUserRequest:
 *       type: object
 *       properties:
 *         name: { type: string }
 *         age: { type: integer }
 *         phone: { type: string }
 *     DonationRequest:
 *       type: object
 *       required: [amount]
 *       properties:
 *         eventId: { type: string, pattern: '^[a-fA-F0-9]{24}$', description: Optional Event ObjectId }
 *         amount: { type: number, exclusiveMinimum: 0 }
 *         paymentMethod: { type: string, enum: [UPI, Card, Net Banking, Wallet] }
 *         transactionId: { type: string }
 *         isAnonymous: { type: boolean, default: false }
 *     EventRequest:
 *       type: object
 *       required: [eventName, description, date, location, eventImage, beneficiaries, requiredFunds]
 *       properties:
 *         eventName: { type: string }
 *         description: { type: string }
 *         date: { type: string, format: date-time }
 *         location: { type: string }
 *         status: { type: string, enum: [upcoming, ongoing, completed, cancelled] }
 *         eventImage: { type: string, format: uri }
 *         beneficiaries: { type: integer, minimum: 0 }
 *         requiredFunds: { type: number, minimum: 0 }
 *     EventUpdateRequest:
 *       allOf:
 *         - $ref: '#/components/schemas/EventRequest'
 *       description: Partial event update; at least one field is required by validation.
 *     EventFundsRequest:
 *       type: object
 *       minProperties: 1
 *       properties:
 *         requiredFunds: { type: number, minimum: 0 }
 *         allocatedFunds: { type: number, minimum: 0 }
 *         fundsUsed: { type: number, minimum: 0 }
 *         fundUsageDetails: { type: string }
 *     FeedbackRequest:
 *       type: object
 *       required: [overallRating, organizationRating, impactRating, whatWentWell, whatCouldBeImproved]
 *       properties:
 *         eventId: { type: string, description: MongoDB ObjectId }
 *         overallRating: { type: integer, minimum: 1, maximum: 5 }
 *         organizationRating: { type: integer, minimum: 1, maximum: 5 }
 *         impactRating: { type: integer, minimum: 1, maximum: 5 }
 *         whatWentWell: { type: string }
 *         whatCouldBeImproved: { type: string }
 *     PaymentStatusRequest:
 *       type: object
 *       required: [paymentStatus]
 *       properties:
 *         paymentStatus: { type: string, enum: [successful, failed] }
 *     AccountStatusRequest:
 *       type: object
 *       required: [accountStatus]
 *       properties:
 *         accountStatus: { type: string, enum: [active, blocked] }
 *     RoleRequest:
 *       type: object
 *       required: [role]
 *       properties:
 *         role: { type: string, enum: [user, admin] }
 * paths:
 *   /api/auth/register:
 *     post:
 *       tags: [Auth]
 *       summary: Register a user
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/RegisterRequest' } } } }
 *       responses:
 *         '201': { description: User registered, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, user: { $ref: '#/components/schemas/User' } } } } } }
 *         '400': { description: User already exists or validation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '500': { description: Registration failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/auth/login:
 *     post:
 *       tags: [Auth]
 *       summary: Log in a user
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/LoginRequest' } } } }
 *       responses:
 *         '200': { description: Login successful, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, token: { type: string }, user: { $ref: '#/components/schemas/User' } } } } } }
 *         '400': { description: Invalid credentials or validation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '500': { description: Login failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/auth/me:
 *     get:
 *       tags: [Auth]
 *       summary: Get the current user
 *       security: [{ bearerAuth: [] }]
 *       responses:
 *         '200': { description: Current user, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, user: { $ref: '#/components/schemas/User' } } } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: User not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *     put:
 *       tags: [Auth]
 *       summary: Update the current user profile
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/UpdateUserRequest' } } } }
 *       responses:
 *         '200': { description: Profile updated, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, user: { $ref: '#/components/schemas/User' } } } } } }
 *         '400': { description: Update or validation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: User not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/events:
 *     get:
 *       tags: [Events]
 *       summary: List events
 *       parameters:
 *         - { name: page, in: query, schema: { type: integer, minimum: 1, default: 1 } }
 *         - { name: limit, in: query, schema: { type: integer, minimum: 1, maximum: 20, default: 10 } }
 *         - { name: search, in: query, schema: { type: string } }
 *         - { name: location, in: query, schema: { type: string } }
 *       responses:
 *         '200': { description: Paginated events, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, page: { type: integer }, limit: { type: integer }, totalEvents: { type: integer }, totalPages: { type: integer }, events: { type: array, items: { $ref: '#/components/schemas/Event' } } } } } } }
 *         '500': { description: Event fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *     post:
 *       tags: [Events]
 *       summary: Create an event
 *       description: Admin-only endpoint.
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/EventRequest' } } } }
 *       responses:
 *         '201': { description: Event created, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, event: { $ref: '#/components/schemas/Event' } } } } } }
 *         '400': { description: Create or validation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/events/featured:
 *     get:
 *       tags: [Events]
 *       summary: Get featured events
 *       parameters: [{ name: limit, in: query, schema: { type: integer, minimum: 1, maximum: 10, default: 6 } }]
 *       responses:
 *         '200': { description: Featured events, content: { application/json: { schema: { type: array, items: { $ref: '#/components/schemas/Event' } } } } }
 *         '500': { description: Event fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/events/{id}:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     get:
 *       tags: [Events]
 *       summary: Get an event by ID
 *       responses:
 *         '200': { description: Event, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, event: { $ref: '#/components/schemas/Event' } } } } } }
 *         '400': { description: Invalid event ID, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: Event not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '500': { description: Event fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *     put:
 *       tags: [Events]
 *       summary: Update an event
 *       description: Admin-only endpoint.
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/EventUpdateRequest' } } } }
 *       responses:
 *         '200': { description: Event updated, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, event: { $ref: '#/components/schemas/Event' } } } } } }
 *         '400': { description: Update or validation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: Event not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *     delete:
 *       tags: [Events]
 *       summary: Delete an event
 *       description: Admin-only endpoint.
 *       security: [{ bearerAuth: [] }]
 *       responses:
 *         '200': { description: Event deleted, content: { application/json: { schema: { $ref: '#/components/schemas/SuccessMessage' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: Event not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/events/{id}/details:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     get:
 *       tags: [Events]
 *       summary: Get event details and feedback ratings
 *       responses:
 *         '200': { description: Event details, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, event: { $ref: '#/components/schemas/Event' }, ratings: { type: object, properties: { totalFeedback: { type: integer }, averageOverallRating: { type: number }, averageOrganizationRating: { type: number }, averageImpactRating: { type: number } } }, recentFeedback: { type: array, items: { $ref: '#/components/schemas/Feedback' } } } } } } }
 *         '404': { description: Event not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/events/{id}/funds:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     put:
 *       tags: [Events]
 *       summary: Update event funds
 *       description: Admin-only endpoint.
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/EventFundsRequest' } } } }
 *       responses:
 *         '200': { description: Event funds updated, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, event: { $ref: '#/components/schemas/Event' } } } } } }
 *         '400': { description: Funds or validation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: Event not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations:
 *     get:
 *       tags: [Donations]
 *       summary: Get all donations
 *       responses:
 *         '200': { description: Donations, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, donations: { type: array, items: { $ref: '#/components/schemas/Donation' } } } } } } }
 *         '500': { description: Donation fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *     post:
 *       tags: [Donations]
 *       summary: Record a donation
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/DonationRequest' } } } }
 *       responses:
 *         '201': { description: Donation recorded, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, donation: { $ref: '#/components/schemas/Donation' } } } } } }
 *         '400': { description: Donation or validation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: Event not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/me:
 *     get:
 *       tags: [Donations]
 *       summary: Get the current user's donations
 *       security: [{ bearerAuth: [] }]
 *       responses:
 *         '200': { description: User donations, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, donations: { type: array, items: { $ref: '#/components/schemas/Donation' } } } } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/{id}:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     get:
 *       tags: [Donations]
 *       summary: Get a donation by ID
 *       responses:
 *         '200': { description: Donation, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, donation: { $ref: '#/components/schemas/Donation' } } } } } }
 *         '404': { description: Donation not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '500': { description: Donation fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/user/{id}:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     get:
 *       tags: [Donations]
 *       summary: Get donations for a user
 *       responses:
 *         '200': { description: User donations, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, donations: { type: array, items: { $ref: '#/components/schemas/Donation' } } } } } } }
 *         '500': { description: Donation fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/pending:
 *     get:
 *       tags: [Donations]
 *       summary: Get pending donations
 *       description: Admin-only endpoint.
 *       security: [{ bearerAuth: [] }]
 *       responses:
 *         '200': { description: Pending donations, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, donations: { type: array, items: { $ref: '#/components/schemas/Donation' } } } } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/successful:
 *     get:
 *       tags: [Donations]
 *       summary: Get successful donations
 *       description: Admin-only endpoint.
 *       security: [{ bearerAuth: [] }]
 *       responses:
 *         '200': { description: Successful donations, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, donations: { type: array, items: { $ref: '#/components/schemas/Donation' } } } } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/failed:
 *     get:
 *       tags: [Donations]
 *       summary: Get failed donations
 *       description: Admin-only endpoint.
 *       security: [{ bearerAuth: [] }]
 *       responses:
 *         '200': { description: Failed donations, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, donations: { type: array, items: { $ref: '#/components/schemas/Donation' } } } } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/funds/total:
 *     get:
 *       tags: [Donations]
 *       summary: Get total successful funds received
 *       responses:
 *         '200': { description: Total funds, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, totalFundsReceived: { type: number } } } } } }
 *         '500': { description: Funds calculation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/funds/summary:
 *     get:
 *       tags: [Donations]
 *       summary: Get funds summary
 *       responses:
 *         '200': { description: Funds summary, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, totalFundsReceived: { type: number }, totalAllocatedFunds: { type: number }, totalFundsUsed: { type: number }, unallocatedFunds: { type: number }, totalRemainingAllocatedFunds: { type: number } } } } } }
 *         '500': { description: Funds summary failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/donations/{id}/status:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     put:
 *       tags: [Donations]
 *       summary: Update donation payment status
 *       description: Admin-only endpoint.
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/PaymentStatusRequest' } } } }
 *       responses:
 *         '200': { description: Donation status updated, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, donation: { $ref: '#/components/schemas/Donation' } } } } } }
 *         '400': { description: Invalid payment status, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: Donation not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/feedback:
 *     get:
 *       tags: [Feedback]
 *       summary: Get all feedback
 *       responses:
 *         '200': { description: Feedback entries, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, feedback: { type: array, items: { $ref: '#/components/schemas/Feedback' } } } } } } }
 *         '500': { description: Feedback fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *     post:
 *       tags: [Feedback]
 *       summary: Submit feedback
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/FeedbackRequest' } } } }
 *       responses:
 *         '201': { description: Feedback submitted, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, feedback: { $ref: '#/components/schemas/Feedback' } } } } } }
 *         '400': { description: Feedback or validation failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/feedback/general:
 *     get:
 *       tags: [Feedback]
 *       summary: Get general feedback
 *       responses:
 *         '200': { description: General feedback, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, feedback: { type: array, items: { $ref: '#/components/schemas/Feedback' } } } } } } }
 *         '500': { description: Feedback fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/feedback/event/{id}:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     get:
 *       tags: [Feedback]
 *       summary: Get feedback for an event
 *       responses:
 *         '200': { description: Event feedback, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, feedback: { type: array, items: { $ref: '#/components/schemas/Feedback' } } } } } } }
 *         '500': { description: Feedback fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/feedback/event/{id}/summary:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     get:
 *       tags: [Feedback]
 *       summary: Get event feedback summary
 *       responses:
 *         '200': { description: Feedback ratings summary, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, totalFeedback: { type: integer }, averageOverallRating: { type: number }, averageOrganizationRating: { type: number }, averageImpactRating: { type: number } } } } } }
 *         '500': { description: Feedback summary failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/admin/dashboard:
 *     get:
 *       tags: [Admin]
 *       summary: Get the admin dashboard
 *       description: Admin-only endpoint. Requires a valid JWT whose role is admin.
 *       security: [{ bearerAuth: [] }]
 *       responses:
 *         '200': { description: Dashboard metrics, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, dashboard: { type: object, properties: { totalUsers: { type: integer }, totalEvents: { type: integer }, activeEvents: { type: integer }, totalFeedback: { type: integer }, totalFundsReceived: { type: number }, totalAllocatedFunds: { type: number }, totalFundsUsed: { type: number }, unallocatedFunds: { type: number }, totalRemainingAllocatedFunds: { type: number }, pendingDonations: { type: integer }, successfulDonations: { type: integer }, failedDonations: { type: integer }, totalBeneficiaries: { type: integer }, upcomingEvents: { type: integer }, averageOverallRating: { type: number } } } } } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '500': { description: Dashboard fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/users:
 *     get:
 *       tags: [Admin]
 *       summary: List all users
 *       description: Admin-only endpoint. Passwords are never returned.
 *       security: [{ bearerAuth: [] }]
 *       responses:
 *         '200': { description: User list, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, count: { type: integer }, users: { type: array, items: { $ref: '#/components/schemas/User' } } } } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '500': { description: User fetch failure, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/users/{id}/status:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     patch:
 *       tags: [Admin]
 *       summary: Block or unblock a user
 *       description: Admin-only endpoint. An admin cannot block their own current account.
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/AccountStatusRequest' } } } }
 *       responses:
 *         '200': { description: Account status updated, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, user: { $ref: '#/components/schemas/User' } } } } } }
 *         '400': { description: Invalid ID, invalid status, or self-block attempt, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: User not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *   /api/users/{id}/role:
 *     parameters: [{ $ref: '#/components/schemas/IdParameter' }]
 *     patch:
 *       tags: [Admin]
 *       summary: Change a user's role
 *       description: Admin-only endpoint. The last admin cannot be demoted.
 *       security: [{ bearerAuth: [] }]
 *       requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/RoleRequest' } } } }
 *       responses:
 *         '200': { description: User role updated, content: { application/json: { schema: { type: object, properties: { success: { type: boolean }, message: { type: string }, user: { $ref: '#/components/schemas/User' } } } } } }
 *         '400': { description: Invalid ID, invalid role, or last-admin protection, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '401': { description: Missing or invalid JWT, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '403': { description: Admin authorization required, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 *         '404': { description: User not found, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
 */
const swaggerSpec = swaggerJSDoc({
    definition: {
        openapi: "3.0.3",
        info: {
            title: "Bhumi Code for Good API",
            version: "1.0.0",
            description: "Bhumi NGO fundraising, events, donations, feedback, authentication and admin APIs"
        },
        servers: [{ url: serverUrl }],
        tags: [
            { name: "Auth" },
            { name: "Events" },
            { name: "Donations" },
            { name: "Feedback" },
            { name: "Admin" }
        ],
        components: {
            securitySchemes: {},
            schemas: {}
        },
        paths: {}
    },
    apis: [path.join(__dirname, "swagger.js")]
});

// swagger-jsdoc treats root-level metadata in this single annotation as path keys.
delete swaggerSpec.paths.openapi;
delete swaggerSpec.paths.info;
delete swaggerSpec.paths.servers;
delete swaggerSpec.paths.put;

module.exports = swaggerSpec;