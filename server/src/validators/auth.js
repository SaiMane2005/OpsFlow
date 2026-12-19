import { z } from "zod";
import { ACCOUNT_STATUSES } from "../constants/domain.js";

export const name = z.string().trim().min(1).max(100);
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z.string().min(1).max(72).refine(
  (value) => Buffer.byteLength(value, "utf8") <= 72,
  "Password must be at most 72 UTF-8 bytes",
);

export const registration = z.strictObject({
  name,
  email,
  password: z.string().min(12).pipe(password),
});

export const login = z.strictObject({ email, password });
export const userParams = z.strictObject({ id: z.string().regex(/^[a-f0-9]{24}$/i) });
export const accountReview = z.strictObject({
  status: z.enum([ACCOUNT_STATUSES.APPROVED, ACCOUNT_STATUSES.REJECTED]),
});
