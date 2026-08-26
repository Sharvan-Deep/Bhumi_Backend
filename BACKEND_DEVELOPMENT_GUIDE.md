# Reusable Node.js Backend Development Guide

This guide explains how this backend is organized and how to reuse the same structure for future websites. It uses Node.js, Express, MongoDB, Mongoose, JWT, Joi, and CommonJS modules.

The central request flow is:

```text
Client request
    -> server.js
    -> route
    -> middleware (database, validation, authentication, authorization)
    -> controller
    -> model/database
    -> JSON response
    -> error handler
```

## 1. Recommended Backend Development Order

Build a new backend in this order. Each layer should have one responsibility.

### Step 1: Decide the features and API contract

Before writing code, list:

- Features: authentication, products, bookings, payments, reviews, and so on.
- Data needed by each feature.
- Which endpoints are public, authenticated, or admin-only.
- Request body, query parameters, URL parameters, response shape, and status codes.
- Relationships between records, for example `review.userId` -> `User`.

Example contract:

```text
POST /api/products
Access: authenticated admin
Body: { name, price, description }
Success: 201 { success: true, product }
Failure: 400 or 401/403
```

### Step 2: Create the project and install dependencies

```bash
npm init -y
npm install express mongoose dotenv cors bcryptjs jsonwebtoken joi
npm install --save-dev nodemon
```

Set the package type to CommonJS if using `require` and `module.exports`:

```json
{
  "type": "commonjs",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```

### Step 3: Create the folder structure

```text
backend/
  server.js                  # Application entry point
  .env                       # Local secrets; never commit this file
  package.json
  config/
    db.js                    # Database connection
  models/                    # Mongoose schemas and collections
  validators/                # Joi request validation schemas
  controllers/               # Business logic for endpoints
  routes/                    # URL and middleware wiring
  middleware/                # Shared request processing
  tests/                     # API and unit tests (recommended)
```

### Step 4: Create the model first

The model defines what data is stored, which values are required, allowed values, defaults, and relationships. Create one model per main resource.

Example `models/Product.js`:

```js
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model("Product", productSchema);
```

Why this comes first: the controller needs a stable data contract, and the route/validator names should match the resource fields.

### Step 5: Create the validator

Models protect the database, but validators reject bad requests before database work begins. Create a Joi schema for every create/update operation.

Example `validators/productValidator.js`:

```js
const Joi = require("joi");

const createProductSchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    description: Joi.string().trim().min(10).max(2000).required(),
    price: Joi.number().min(0).required()
});

const updateProductSchema = Joi.object({
    name: Joi.string().trim().min(2).max(100),
    description: Joi.string().trim().min(10).max(2000),
    price: Joi.number().min(0)
}).min(1);

module.exports = { createProductSchema, updateProductSchema };
```

Use `.required()` for create fields and `.min(1)` for partial updates so an empty update is rejected.

### Step 6: Write controller functions

Controllers contain business logic. They read `req.params`, `req.query`, `req.body`, and `req.user`, call models, then send a response. They should not contain route registration.

Example `controllers/productController.js`:

```js
const Product = require("../models/Product");

const createProduct = async (req, res) => {
    try {
        const product = await Product.create({
            ...req.body,
            ownerId: req.user.id
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            product
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Failed to create product",
            error: error.message
        });
    }
};

const getProducts = async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            count: products.length,
            products
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch products",
            error: error.message
        });
    }
};

module.exports = { createProduct, getProducts };
```

Useful Mongoose operations used by this project:

```js
Model.create(data);                         // insert
Model.find(filter);                         // many records
Model.findOne(filter);                      // one record
Model.findById(id);                         // record by ObjectId
Model.findByIdAndUpdate(id, data, options); // update
Model.findByIdAndDelete(id);                // delete
Model.countDocuments(filter);               // count
Model.aggregate(pipeline);                  // totals, averages, reports
query.populate("userId", "name email");     // include related fields
```

Always check for `null` after `findById`, update, or delete and return `404` when the record does not exist.

### Step 7: Create the route file

Routes import Express, controller functions, and only the middleware needed by each endpoint. The order is important: authentication should run before authorization, and validation should run before the controller.

Example `routes/productRoutes.js`:

```js
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/adminMiddleware");
const validate = require("../middleware/validate");
const {
    createProductSchema,
    updateProductSchema
} = require("../validators/productValidator");
const {
    createProduct,
    getProducts
} = require("../controllers/productController");

router.get("/", getProducts);
router.post(
    "/",
    protect,
    authorize("admin"),
    validate(createProductSchema),
    createProduct
);

module.exports = router;
```

`router.get("/", ...)` becomes `/api/products/` when mounted with `app.use("/api/products", productRoutes)`.

### Step 8: Mount the route in `server.js`

```js
const productRoutes = require("./routes/productRoutes");

app.use(express.json());
app.use("/api/products", productRoutes);
```

Keep all route mounts before the final error handler. A clean order is:

```js
app.use(cors(corsOptions));
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use(errorHandler);
```

### Step 9: Add environment configuration and database connection

`.env` example:

```env
PORT=5000
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/databaseName
JWT_SECRET=use-a-long-random-secret
NODE_ENV=development
REQUIRE_DB=false
```

`config/db.js`:

```js
const mongoose = require("mongoose");

const connectDB = async () => {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
};

module.exports = connectDB;
```

Load environment variables before using them:

```js
require("dotenv").config();
const connectDB = require("./config/db");
```

Add `.env` to `.gitignore`. Never place passwords, JWT secrets, or database URLs in source code.

### Step 10: Test each layer and endpoint

For every endpoint test:

1. Valid input and expected success status.
2. Missing required fields and invalid formats.
3. Missing, invalid, and expired JWTs.
4. A normal user attempting an admin endpoint.
5. An unknown or malformed record ID.
6. A duplicate unique value such as an email.
7. Database unavailable behavior.

Start this project with:

```bash
npm run dev
```

Check `GET /health` before testing database-dependent routes.

## 2. What Each Folder Does

### `server.js`

The composition root. It imports Express, configuration, the database connector, route modules, and the error handler. It creates the app, enables CORS and JSON parsing, checks database availability, mounts routes, starts the server, and exports the app for tests.

### `config/`

Infrastructure setup. `config/db.js` owns the Mongoose connection so controllers do not need to know how the database starts.

### `models/`

Persistence definitions. A model is created from a Mongoose schema and exported for use by controllers. Use `ref` for relationships and `populate` only the fields the client needs.

### `validators/`

Input contracts. These are imported by routes and passed into the reusable `validate(schema)` middleware.

### `middleware/`

Reusable request functions. Middleware can end a request with a response or call `next()` to continue.

- `authMiddleware.js`: verifies the `Bearer` JWT and sets `req.user`.
- `adminMiddleware.js`: checks `req.user.role` against allowed roles.
- `validate.js`: validates `req.body` using Joi.
- `errorMiddleware.js`: final fallback for errors passed to Express.

### `controllers/`

Feature behavior. Controllers should validate business rules, use models, and return consistent HTTP responses. Keep database queries and calculations here, not in route files.

### `routes/`

Public API surface. A route file connects HTTP methods and paths to middleware and controller functions.

## 3. Authentication and Authorization Pattern

### Registration

1. `POST /api/auth/register` receives user data.
2. `validate(registerSchema)` checks the body.
3. The controller checks whether the email exists.
4. `bcryptjs` hashes the password before saving.
5. The response excludes the password.

### Login

1. Validate email and password.
2. Find the user by email.
3. Compare the plain password with the stored hash using `bcrypt.compare`.
4. Sign a JWT containing only the needed identity data, such as user ID and role.
5. Return the token to the client.

```js
const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
);
```

### Protected endpoint

The client sends:

```text
Authorization: Bearer <token>
```

Use `protect` before a controller. Use `authorize("admin")` after `protect` for role-based access.

```js
router.delete("/:id", protect, authorize("admin"), deleteProduct);
```

Never trust a user ID or role supplied in the request body. Use the identity assigned by `protect`.

## 4. Current Project Feature Map

### Authentication: `/api/auth`

| Method | Path | Access | Controller |
|---|---|---|---|
| POST | `/register` | Public | `registerUser` |
| POST | `/login` | Public | `loginUser` |
| GET | `/me` | User | `getCurrentUser` |
| PUT | `/me` | User | `updateUser` |

### Events: `/api/events`

| Method | Path | Access | Controller |
|---|---|---|---|
| GET | `/` | Public | `getAllEvents` |
| GET | `/featured` | Public | `getFeaturedEvents` |
| GET | `/:id/details` | Public | `getEventDetails` |
| GET | `/:id` | Public | `getEventById` |
| POST | `/` | Admin | `createEvent` |
| PUT | `/:id` | Admin | `updateEvent` |
| PUT | `/:id/funds` | Admin | `updateEventFunds` |
| DELETE | `/:id` | Admin | `deleteEvent` |

### Donations: `/api/donations`

| Method | Path | Access | Controller |
|---|---|---|---|
| GET | `/` | Public | `getAllDonations` |
| GET | `/me` | User | `getMyDonations` |
| GET | `/user/:id` | Public | `getUserDonations` |
| GET | `/:id` | Public | `getDonationById` |
| POST | `/` | User | `createDonation` |
| GET | `/funds/total` | Public | `getTotalFundsReceived` |
| GET | `/funds/summary` | Public | `getFundsSummary` |
| GET | `/pending` | Admin | `getPendingDonations` |
| GET | `/successful` | Admin | `getSuceessfulDonations` |
| GET | `/failed` | Admin | `getFailedDonations` |
| PUT | `/:id/status` | Admin | `updateDonationStatus` |

### Feedback: `/api/feedback`

| Method | Path | Access | Controller |
|---|---|---|---|
| GET | `/` | Public | `getAllFeedback` |
| GET | `/general` | Public | `getGeneralFeedback` |
| GET | `/event/:id` | Public | `getFeedbackByEvent` |
| GET | `/event/:id/summary` | Public | `getEventFeedbackSummary` |
| POST | `/` | User | `createFeedback` |

### Admin: `/api/admin`

| Method | Path | Access | Controller |
|---|---|---|---|
| GET | `/dashboard` | Admin | `getAdminDashboard` |

## 5. Response and Status Code Convention

Use one predictable JSON shape:

```js
{ "success": true, "data": {} }
{ "success": false, "message": "Readable error message" }
```

Recommended statuses:

| Status | Meaning |
|---|---|
| 200 | Successful read or update |
| 201 | Successful creation |
| 400 | Invalid input or business rule |
| 401 | Missing or invalid authentication |
| 403 | Authenticated but not allowed |
| 404 | Resource does not exist |
| 409 | Conflict, such as duplicate email |
| 500 | Unexpected server error |
| 503 | Required dependency is unavailable |

## 6. Important Improvements for Reuse

The following items exist in the current code and should be corrected when using this structure in another project:

1. In `routes/donationRoutes.js`, `POST /` is registered twice. Keep the validated version and remove the duplicate unvalidated route.
2. Mount every route before `app.use(errorHandler)` and before starting the server. This makes startup and testing deterministic.
3. Protect sensitive donation and user data. Public `GET /donations` and `GET /donations/user/:id` may expose personal information; require authentication and enforce ownership or admin access.
4. Validate MongoDB IDs before constructing `ObjectId` values. Invalid IDs should return `400`, not become generic `500` errors.
5. Do not return raw `error.message` in production responses. Log detailed errors server-side and return a safe message to clients.
6. Do not allow public registration to submit `role: "admin"`. The current model default is useful, but admin creation should be a controlled operation.
7. Add rate limiting, secure headers, request size limits, structured logging, and an allowlist of production CORS origins.
8. Use a global async error wrapper or `next(error)` to avoid repeating `try/catch` blocks in every controller.

## 7. Reusable Checklist for a New Feature

- [ ] Add the Mongoose model and define relationships, defaults, and database constraints.
- [ ] Add Joi schemas for create and update requests.
- [ ] Add controller functions for each operation.
- [ ] Export every controller function used by routes.
- [ ] Add a route file and import only required middleware and validators.
- [ ] Order middleware as `protect`, `authorize`, `validate`, controller when all are needed.
- [ ] Mount the route in `server.js`.
- [ ] Add authentication and ownership checks for private records.
- [ ] Add success, validation, auth, not-found, and database-failure responses.
- [ ] Test the endpoint with valid and invalid requests.
- [ ] Update the API table and environment documentation.

## 8. Minimal New Feature Template

```js
// routes/itemRoutes.js
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { createItemSchema } = require("../validators/itemValidator");
const { createItem, getItems } = require("../controllers/itemController");

router.get("/", getItems);
router.post("/", protect, validate(createItemSchema), createItem);

module.exports = router;
```

```js
// server.js
const itemRoutes = require("./routes/itemRoutes");
app.use("/api/items", itemRoutes);
```

The reusable rule is simple: **model defines the data, validator defines acceptable input, controller performs the work, route defines access and URL, and `server.js` assembles the application.**