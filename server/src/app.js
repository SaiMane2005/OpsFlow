import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { readEnv } from "./config/env.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import apiRoutes from "./routes/api.js";

export function createApp(config = readEnv(process.env, { requireDatabase: false })) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.TRUST_PROXY_HOPS);
  app.use(helmet());

  if (config.NODE_ENV === "development") app.use(morgan("dev"));

  app.use(cors({
    origin: (origin, callback) => callback(null, origin === config.CLIENT_URL ? origin : false),
    credentials: true,
  }));
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: false, limit: "100kb", parameterLimit: 100 }));
  app.use(cookieParser());

  app.get("/api/v1/health", (_req, res) => {
    res.status(200).json({ success: true, message: "OpsFlow API is running" });
  });
  app.use("/api/v1", apiRoutes(config));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

export default createApp();
