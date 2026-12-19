import "dotenv/config";
import { z } from "zod";

const origin = z.string().trim().url().refine((value) => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && url.origin === value;
  } catch {
    return false;
  }
});

const jwtSecret = z.string().min(32).refine((value) => value.trim() === value);

const httpSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_URL: origin.optional(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  JWT_SECRET: jwtSecret.optional(),
});

const runtimeSchema = httpSchema.extend({
  MONGODB_URI: z.string().trim().regex(/^mongodb(?:\+srv)?:\/\/\S+$/),
  JWT_SECRET: jwtSecret,
});

export function readEnv(source = process.env, { requireDatabase = true } = {}) {
  const schema = (requireDatabase ? runtimeSchema : httpSchema).superRefine((env, context) => {
    if (env.NODE_ENV === "production" && !env.CLIENT_URL?.startsWith("https://")) {
      context.addIssue({ code: "custom", path: ["CLIENT_URL"], message: "HTTPS origin required" });
    }
  });
  const result = schema.safeParse(source);
  if (!result.success) {
    const fields = result.error.issues.map(({ path }) => path.join(".")).join(", ");
    throw new Error(`Invalid environment configuration (${fields})`);
  }
  return { CLIENT_URL: "http://localhost:5173", ...result.data };
}
