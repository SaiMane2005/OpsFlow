import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { ROLES } from "../constants/domain.js";
import { authController, getUsers } from "../controllers/authController.js";
import * as incidents from "../controllers/incidentController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { protectWrites } from "../middleware/csrf.js";
import { validate } from "../middleware/validate.js";
import { createSession } from "../utils/session.js";
import { login, registration } from "../validators/auth.js";
import { assignment, incidentFilters, incidentParams, newIncident, statusUpdate } from "../validators/incidents.js";

export default function apiRoutes(config) {
  const router = Router();
  const session = createSession(config);
  const auth = authController(session);
  const signedIn = authenticate(session);
  const admin = authorize(ROLES.ADMIN);
  const incidentId = validate("params", incidentParams);
  const csrf = protectWrites(config.CLIENT_URL);

  const authLimiter = (limit) => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "Too many authentication attempts. Try again later." },
  });

  router.use("/auth", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.post("/auth/register", csrf, authLimiter(20), validate("body", registration), auth.register);
  router.post("/auth/login", csrf, authLimiter(10), validate("body", login), auth.login);
  router.post("/auth/logout", csrf, auth.logout);
  router.get("/auth/me", signedIn, auth.me);
  router.get("/users", signedIn, admin, getUsers);
  router.get("/dashboard/stats", signedIn, incidents.stats);
  router.post("/incidents", signedIn, csrf, validate("body", newIncident), incidents.create);
  router.get("/incidents", signedIn, validate("query", incidentFilters), incidents.list);
  router.get("/incidents/:id", signedIn, incidentId, incidents.detail);
  router.patch("/incidents/:id/assign", signedIn, admin, csrf, incidentId, validate("body", assignment), incidents.assign);
  router.patch("/incidents/:id/status", signedIn, csrf, incidentId, validate("body", statusUpdate), incidents.status);
  return router;
}
