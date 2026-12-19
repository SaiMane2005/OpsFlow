import User from "../models/User.js";
import { ACCOUNT_STATUSES } from "../constants/domain.js";
import AppError from "../utils/AppError.js";

export function authenticate(session) {
  return async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const token = session.identify(req);
    req.user = token ? await User.findOne({
      _id: token.userId, tokenVersion: token.tokenVersion, status: ACCOUNT_STATUSES.APPROVED,
    }) : null;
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
