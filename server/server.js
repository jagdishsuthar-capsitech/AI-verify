import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pool } from "./db/index.js";
import authRoutes from "./routes/authRoutes.js";
import { protect } from "./middleware/authMiddleware.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import validationRoutes from "./routes/validationRoutes.js";
import complianceRoutes from "./routes/complianceRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import riskRoutes from "./routes/riskRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";


const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Notification routes
app.use("/api/notifications", notificationRoutes);

// Home route
app.get("/", (req, res) => {
  res.status(200).send("VeriLedger AI Server is Live!");
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/validation", validationRoutes);
app.use("/api/compliance", complianceRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/risk", riskRoutes);

app.get("/api/protected", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You have accessed a protected route!",
    user: req.user,
  });
});

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "VeriLedger AI API is running",
  });
});

// Test Neon database connection
app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.status(200).json({
      success: true,
      message: "Neon database connected successfully!",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error("Server error:", error);

  if (error.name === "MulterError") {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "File exceeds the 10 MB upload limit"
          : error.message,
    });
  }

  if (error.message === "Only PDF, JPG and PNG files are allowed") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Internal server error",
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`VeriLedger AI server running on port ${PORT}`);
});
