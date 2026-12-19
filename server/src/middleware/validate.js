import AppError from "../utils/AppError.js";

export function validate(source, schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const field = result.error.issues[0].path.join(".");
      throw new AppError(field ? `Invalid ${source} field: ${field}` : `Invalid ${source}`, 400);
    }

    req.validated ??= {};
    req.validated[source] = result.data;
    next();
  };
}
