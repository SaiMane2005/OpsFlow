import AppError from "../utils/AppError.js";

export function protectWrites(clientOrigin) {
  return (req, _res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

    const origin = req.get("Origin");
    if (req.get("X-CSRF-Protection") !== "1" || (origin && origin !== clientOrigin)) {
      throw new AppError("CSRF protection rejected this request", 403);
    }
    next();
  };
}
