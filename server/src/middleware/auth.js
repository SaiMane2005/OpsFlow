import User from "../models/User.js";
import AppError from "../utils/AppError.js";

export function authenticate(session) {
  return async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const id = session.identify(req);
    req.user = id ? await User.findById(id) : null;
    if (!req.user) throw new AppError("Authentication required", 401);
    next();
  };
}

export function authorize(role) {
  return (req, _res, next) => {
    if (req.user.role !== role) throw new AppError("Insufficient permissions", 403);
    next();
  };
}
