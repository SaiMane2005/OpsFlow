import "dotenv/config";
import bcrypt from "bcrypt";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { ACCOUNT_STATUSES, ROLES } from "./constants/domain.js";
import { buildDemoIncidents } from "./demoIncidents.js";
import Incident from "./models/Incident.js";
import User from "./models/User.js";
import AppError from "./utils/AppError.js";
import { email, registration } from "./validators/auth.js";

function localDatabase(env) {
  if (env.NODE_ENV !== "development") {
    throw new AppError("Demo seeding requires NODE_ENV=development.", 400);
  }
  let uri;
  try {
    uri = new URL(env.MONGODB_URI);
  } catch {
    throw new AppError("Set MONGODB_URI to a local MongoDB URI with an explicit database name.", 400);
  }
  const database = uri.pathname.slice(1);
  if (uri.protocol !== "mongodb:" || !["localhost", "127.0.0.1", "[::1]"].includes(uri.hostname)
    || !/^[a-z0-9_-]+$/i.test(database) || /^(admin|config|local)$/i.test(database) || uri.hash) {
    throw new AppError("Demo seeding requires a loopback MongoDB connection to a named application database.", 400);
  }
  return uri.href;
}

function configuredAccounts(env) {
  const accounts = [
    ["DEMO_ADMIN", ROLES.ADMIN],
    ["DEMO_ENGINEER", ROLES.ENGINEER],
  ];
  if (env.DEMO_SECOND_ENGINEER_EMAIL) accounts.push(["DEMO_SECOND_ENGINEER", ROLES.ENGINEER]);

  const configs = accounts.map(([prefix, role]) => {
    const address = email.safeParse(env[prefix + "_EMAIL"]);
    if (!address.success) throw new AppError("Set a valid " + prefix + "_EMAIL.", 400);
    return { prefix, email: address.data, role };
  });
  if (new Set(configs.map((account) => account.email)).size !== configs.length) {
    throw new AppError("Configure a different email for each demo account.", 400);
  }
  return configs;
}

async function loadDemoAccounts(configs, env) {
  const existing = await User.find({ email: { $in: configs.map((account) => account.email) } });
  // Check every configured account before creating any of them.
  const accounts = configs.map((config) => {
    const user = existing.find((item) => item.email === config.email);
    if (user) {
      if (user.role !== config.role || user.status !== ACCOUNT_STATUSES.APPROVED) {
        throw new AppError(config.prefix + "_EMAIL must reference an approved account with the configured role.", 400);
      }
      return { user };
    }
    const input = registration.safeParse({
      email: config.email, name: env[config.prefix + "_NAME"], password: env[config.prefix + "_PASSWORD"],
    });
    if (!input.success) {
      throw new AppError("For a new account, set a valid " + config.prefix + "_NAME and " + config.prefix + "_PASSWORD.", 400);
    }
    return { input: input.data, role: config.role };
  });

  const users = [];
  for (const account of accounts) {
    if (account.user) {
      users.push(account.user);
    } else {
      const { name, email, password } = account.input;
      const passwordHash = await bcrypt.hash(password, 12);
      users.push(await User.create({ name, email, passwordHash, role: account.role, status: ACCOUNT_STATUSES.APPROVED }));
    }
  }
  return users;
}

async function seed(env) {
  const uri = localDatabase(env);
  const accounts = configuredAccounts(env);
  await connectDatabase(uri, { directConnection: true });
  const [admin, ...engineers] = await loadDemoAccounts(accounts, env);
  const incidents = buildDemoIncidents(admin, engineers).map((record) => new Incident({ ...record, __v: 0 }));
  await Promise.all(incidents.map((incident) => incident.validate()));
  const operations = incidents.map((incident) => {
    // Use the collection after validation so repeat runs cannot change updatedAt.
    const { _id, ...fields } = incident.toObject();
    return { updateOne: { filter: { _id }, update: { $setOnInsert: fields }, upsert: true } };
  });
  const result = await Incident.collection.bulkWrite(operations, { ordered: false });
  console.log(`Demo incidents: ${result.upsertedCount} added, ${result.matchedCount} already present.`);
}

try {
  await seed(process.env);
} catch (error) {
  console.error(error instanceof AppError ? error.message : "Demo seed failed. Check the database connection and demo account configuration.");
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
