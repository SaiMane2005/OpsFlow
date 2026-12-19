import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import {
  notFound,
  errorHandler,
} from "./middleware/errorMiddleware.js";

const app = express();

const clientURL = process.env.CLIENT_URL?.trim();

if (process.env.NODE_ENV === "production" && !clientURL) {
  throw new Error("CLIENT_URL is required in production");
}

// Security headers
app.use(helmet());

// Request logging
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// CORS configuration
app.use(
  cors({
    origin: clientURL || "http://localhost:5173",
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: "100kb" }));

app.use(
  express.urlencoded({
    extended: false,
    limit: "100kb",
    parameterLimit: 100,
  })
);

// Cookie parsing
app.use(cookieParser());

// Health check
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "OpsFlow API is running",
  });
});

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;
