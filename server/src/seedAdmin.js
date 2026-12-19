import { readEnv } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { ROLES } from "./constants/domain.js";
import { createUser } from "./services/authService.js";
import AppError from "./utils/AppError.js";
import { registration } from "./validators/auth.js";

try {
  const input = registration.safeParse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  if (!input.success) {
    throw new AppError("Set valid ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD values", 400);
  }
  const config = readEnv();
  await connectDatabase(config.MONGODB_URI);
  await createUser(input.data, ROLES.ADMIN);
  console.log("Administrator created");
} catch (error) {
  console.error(error instanceof AppError ? error.message : "Administrator seed failed. Check database and environment configuration.");
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
