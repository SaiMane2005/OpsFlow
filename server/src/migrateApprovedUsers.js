import mongoose from "mongoose";
import { readEnv } from "./config/env.js";
import { ACCOUNT_STATUSES, ROLES } from "./constants/domain.js";
import User from "./models/User.js";
import { email } from "./validators/auth.js";

async function migrate(args) {
  const apply = args[0] === "--apply";
  const addresses = (apply ? args.slice(1) : args).map((value) => email.safeParse(value));
  if (!addresses.length || addresses.some((result) => !result.success)) {
    throw new Error("Supply one or more explicitly verified email addresses after the optional --apply flag.");
  }
  const emails = [...new Set(addresses.map((result) => result.data))];
  const { MONGODB_URI } = readEnv();
  await mongoose.connect(MONGODB_URI, { autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 5000 });

  const users = await User.find({ email: { $in: emails }, role: { $in: Object.values(ROLES) } }).select("_id status").lean();
  const legacy = users.filter((user) => user.status === undefined);
  const approved = users.filter((user) => user.status === ACCOUNT_STATUSES.APPROVED);
  const skipped = emails.length - legacy.length - approved.length;
  console.log(`Allowlist review: ${legacy.length} legacy, ${approved.length} already approved, ${skipped} missing or ineligible.`);
  if (!apply) return;
  if (skipped) throw new Error("Apply refused. Remove missing or ineligible accounts from the allowlist.");

  const result = await User.updateMany(
    { _id: { $in: legacy.map((user) => user._id) }, status: { $exists: false } },
    { $set: { status: ACCOUNT_STATUSES.APPROVED }, $inc: { tokenVersion: 1 } },
  );
  console.log(`Approved ${result.modifiedCount} legacy account(s).`);
}

try {
  await migrate(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof mongoose.Error || error.name.startsWith("Mongo")
    ? "Migration could not access the configured database." : error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
