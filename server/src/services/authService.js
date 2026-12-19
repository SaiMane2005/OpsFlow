import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import { ROLES } from "../constants/domain.js";
import AppError from "../utils/AppError.js";

const BCRYPT_COST = 12;
let dummyHash;

export async function createUser({ name, email, password }, role = ROLES.ENGINEER) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  try {
    return await User.create({ name, email, passwordHash, role });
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
  return user;
}

export function listEngineers() {
  return User.find({ role: ROLES.ENGINEER }).sort({ name: 1, _id: 1 });
}
