import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import { ACCOUNT_STATUSES, ROLES } from "../constants/domain.js";
import AppError from "../utils/AppError.js";

const BCRYPT_COST = 12;
let dummyHash;
const pendingEngineer = {
  role: ROLES.ENGINEER,
  $or: [{ status: ACCOUNT_STATUSES.PENDING }, { status: { $exists: false } }],
};
const reviewFields = "_id name email status createdAt";

export async function createUser({ name, email, password }, role = ROLES.ENGINEER) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const status = role === ROLES.ADMIN ? ACCOUNT_STATUSES.APPROVED : ACCOUNT_STATUSES.PENDING;
  try {
    return await User.create({ name, email, passwordHash, role, status });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new AppError("Email is already registered", 409);
    }
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) dummyHash ??= bcrypt.hash(randomBytes(32).toString("hex"), BCRYPT_COST);
  const hash = user ? user.passwordHash : await dummyHash;
  const valid = await bcrypt.compare(password, hash);

  if (!user || !valid) throw new AppError("Invalid email or password", 401);
  if (user.status === ACCOUNT_STATUSES.REJECTED) throw new AppError("Your account request was rejected.", 403);
  if (user.status !== ACCOUNT_STATUSES.APPROVED) throw new AppError("Your account is pending administrator approval.", 403);
  return user;
}

export function listEngineers() {
  return User.find({ role: ROLES.ENGINEER, status: ACCOUNT_STATUSES.APPROVED }).sort({ name: 1, _id: 1 });
}

export function listPendingEngineers() {
  return User.find(pendingEngineer).select(reviewFields).sort({ createdAt: 1, _id: 1 });
}

export async function reviewEngineer(id, status) {
  const user = await User.findOneAndUpdate(
    { _id: id, ...pendingEngineer },
    { $set: { status }, $inc: { tokenVersion: 1 } },
    { returnDocument: "after", projection: reviewFields, runValidators: true },
  );
  if (!user) throw new AppError("Only pending engineer accounts can be reviewed", 409);
  return user;
}

export function invalidateSession({ userId, tokenVersion }) {
  return User.updateOne({ _id: userId, tokenVersion }, { $inc: { tokenVersion: 1 } });
}
