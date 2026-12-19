import AppError from "../utils/AppError.js";

export const notFound = (req, res, next) => {
  next(new AppError("Route not found", 404));
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = 500;
  let message = "Internal server error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.name === "VersionError") {
    statusCode = 409;
    message = "Incident changed concurrently. Reload it before retrying.";
  } else if (err.name === "MongoServerSelectionError" || err.name === "MongoNetworkError") {
    statusCode = 503;
    message = "Database is temporarily unavailable";
  } else {
    switch (err.type) {
      case "entity.parse.failed":
        statusCode = 400;
        message = "Invalid JSON format";
        break;

      case "entity.too.large":
        statusCode = 413;
        message = "Request body too large";
        break;

      case "parameters.too.many":
        statusCode = 413;
        message = "Too many request parameters";
        break;

      case "encoding.unsupported":
      case "charset.unsupported":
        statusCode = 415;
        message = "Unsupported request encoding";
        break;

      case "request.size.invalid":
        statusCode = 400;
        message = "Invalid request size";
        break;

      default:
        console.error("Unexpected request error:", err.name);
    }
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};
