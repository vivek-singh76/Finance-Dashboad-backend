const path = require("node:path");
const express = require("express");
const { HttpError } = require("./errors");
const { initializeDatabase } = require("./db");
const { authenticateRequest } = require("./middleware/auth");
const { authorize } = require("./middleware/authorize");
const dashboardRoutes = require("./routes/dashboard");
const recordRoutes = require("./routes/records");
const userRoutes = require("./routes/users");
const { getUserByEmail } = require("./services/userService");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/auth/admin-login", async (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return next(new HttpError(400, "Email and password are required."));
  }

  if (email !== "admin@finance.local" || password !== "admin123") {
    return next(new HttpError(401, "Invalid admin credentials."));
  }

  const adminUser = await getUserByEmail(email);

  if (!adminUser) {
    return next(new HttpError(404, "Admin user not found."));
  }

  if (adminUser.status !== "active") {
    return next(new HttpError(403, "Admin user is inactive."));
  }

  res.json({
    message: "Admin login successful.",
    data: {
      userId: String(adminUser.id),
      user: adminUser
    }
  });
});

app.use(authenticateRequest);

app.get("/me", (req, res) => {
  res.json({ data: req.currentUser });
});

app.use("/dashboard", authorize("viewer", "analyst", "admin"), dashboardRoutes);
app.use("/records", authorize("analyst", "admin"), recordRoutes);
app.use("/users", authorize("admin"), userRoutes);

app.use((req, _res, next) => {
  next(new HttpError(404, `Route ${req.method} ${req.path} not found.`));
});

app.use((error, _req, res, _next) => {
  if (error instanceof HttpError) {
    return res.status(error.statusCode).json({
      error: error.message,
      details: error.details || null
    });
  }

  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({
      error: "Malformed JSON request body.",
      details: null
    });
  }

  console.error(error);
  return res.status(500).json({
    error: "Internal server error.",
    details: null
  });
});

const port = Number(process.env.PORT || 3000);

if (require.main === module) {
  initializeDatabase()
    .then(() => {
      app.listen(port, () => {
        console.log(`Finance dashboard backend running on port ${port}`);
      });
    })
    .catch((error) => {
      console.error("Failed to initialize MongoDB connection.");
      console.error(error);
      process.exit(1);
    });
}

module.exports = app;
