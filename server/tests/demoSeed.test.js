import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { promisify } from "node:util";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { afterAll, beforeAll, expect, it } from "vitest";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import Incident from "../src/models/Incident.js";
import User from "../src/models/User.js";
import { getStats } from "../src/services/dashboardService.js";
import { createIncident, listIncidents } from "../src/services/incidentService.js";

const run = promisify(execFile);
const password = randomBytes(20).toString("hex");
const adminEmail = "demo-admin@example.test";
const engineerEmail = "demo-engineer@example.test";
const secondEmail = "demo-oncall@example.test";
let mongo;
let env;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1" } });
  env = {
    SystemRoot: process.env.SystemRoot,
    DOTENV_CONFIG_PATH: "seed-tests-no-env",
    NODE_ENV: "development",
    MONGODB_URI: mongo.getUri("opsflow_demo_seed_test"),
    DEMO_ADMIN_EMAIL: adminEmail, DEMO_ADMIN_NAME: "Demo Administrator", DEMO_ADMIN_PASSWORD: password,
    DEMO_ENGINEER_EMAIL: engineerEmail, DEMO_ENGINEER_NAME: "Demo Engineer", DEMO_ENGINEER_PASSWORD: password,
    DEMO_SECOND_ENGINEER_EMAIL: secondEmail, DEMO_SECOND_ENGINEER_NAME: "Demo On-call Engineer", DEMO_SECOND_ENGINEER_PASSWORD: password,
  };
  await connectDatabase(env.MONGODB_URI);
}, 180000);

afterAll(async () => {
  try {
    await disconnectDatabase();
  } finally {
    await mongo?.stop();
  }
});

function seed(overrides = {}) {
  return run(process.execPath, ["src/seedDemo.js"], { env: { ...env, ...overrides } });
}

it("refuses production and non-loopback databases before seeding", async () => {
  await expect(seed({ NODE_ENV: "production" })).rejects.toMatchObject({
    stderr: expect.stringContaining("requires NODE_ENV=development"),
  });
  await expect(seed({ MONGODB_URI: "mongodb://remote.example.test/opsflow" })).rejects.toMatchObject({
    stderr: expect.stringContaining("requires a loopback MongoDB connection"),
  });
  expect(await User.countDocuments()).toBe(0);
  expect(await Incident.countDocuments()).toBe(0);
}, 15000);

it("creates a varied, valid demo dataset and preserves accounts and incidents when rerun", async () => {
  const first = await seed();
  expect(first.stdout).toContain("15 added, 0 already present");
  const users = await User.find().select("+passwordHash").lean();
  expect(users).toHaveLength(3);
  expect(users.every((user) => user.status === "APPROVED")).toBe(true);
  const admin = users.find((user) => user.email === adminEmail);
  const engineer = users.find((user) => user.email === engineerEmail);
  const second = users.find((user) => user.email === secondEmail);
  expect(admin.role).toBe("ADMIN");
  expect(engineer.role).toBe("ENGINEER");
  expect(second.role).toBe("ENGINEER");

  const incidents = await Incident.find().lean();
  expect(incidents).toHaveLength(15);
  expect(new Set(incidents.map(({ severity }) => severity))).toEqual(new Set(["P1", "P2", "P3", "P4"]));
  expect(new Set(incidents.map(({ affectedService }) => affectedService)).size).toBe(15);
  const lifecycle = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
  expect(new Set(incidents.map(({ status }) => status))).toEqual(new Set(lifecycle));
  for (const incident of incidents) {
    const { activityHistory: history } = incident;
    const transitions = history.filter(({ type }) => type === "STATUS_CHANGED");
    const reached = lifecycle.slice(0, lifecycle.indexOf(incident.status) + 1);
    expect(history[0]).toMatchObject({ type: "CREATED", status: "OPEN", actor: incident.reportedBy, at: incident.createdAt });
    expect(history.at(-1).at).toEqual(incident.updatedAt);
    expect(history.every((event, index) => index === 0 || event.at > history[index - 1].at)).toBe(true);
    expect(transitions.map(({ previousStatus }) => previousStatus)).toEqual(reached.slice(0, -1));
    expect(transitions.map(({ status }) => status)).toEqual(reached.slice(1));
    const assignment = history.find(({ type }) => type === "ASSIGNED");
    if (incident.assignedTo) {
      expect(assignment).toMatchObject({ actor: admin._id, assignee: incident.assignedTo, previousAssignee: null });
    } else {
      expect(assignment).toBeUndefined();
    }
    for (const transition of transitions) {
      expect(transition.actor).toEqual(transition.status === "CLOSED" ? admin._id : incident.assignedTo);
    }
    const resolution = transitions.find(({ status }) => status === "RESOLVED");
    expect(incident.resolvedAt).toEqual(resolution?.at ?? null);
    expect(Boolean(incident.resolutionNotes?.trim())).toBe(Boolean(resolution));
    expect(incident.closedAt).toEqual(transitions.find(({ status }) => status === "CLOSED")?.at ?? null);
  }

  const dashboard = await getStats(engineer);
  expect(dashboard.total).toBe(15);
  expect(dashboard.recentIncidents).toHaveLength(5);
  expect(dashboard.assignedToMe).toBeGreaterThan(0);
  const secondPage = await listIncidents({ page: 2, limit: 10, sort: "newest" }, engineer);
  expect(secondPage.incidents).toHaveLength(5);
  const filtered = await listIncidents({ severity: "P1", status: "OPEN", page: 1, limit: 10 }, engineer);
  expect(filtered.incidents.length).toBeGreaterThan(0);

  await createIncident({
    title: "Existing local incident", description: "Created outside the seed.", affectedService: "Local QA", severity: "P4",
  }, engineer);
  await Incident.updateOne({ _id: incidents[0]._id }, { $set: { title: "Edited demo incident" } });
  const edited = await Incident.findById(incidents[0]._id).lean();
  const repeat = await seed({ DEMO_ADMIN_PASSWORD: undefined, DEMO_ENGINEER_PASSWORD: undefined, DEMO_SECOND_ENGINEER_PASSWORD: undefined });
  expect(repeat.stdout).toContain("0 added, 15 already present");
  expect(await Incident.countDocuments()).toBe(16);
  expect(await Incident.findById(edited._id).lean()).toEqual(edited);
  expect(await User.find().select("+passwordHash").lean()).toEqual(users);
}, 30000);

it("refuses a configured account that is pending without modifying it", async () => {
  const pending = await User.create({
    email: "pending-demo@example.test", name: "Pending Engineer", passwordHash: "not-a-login-fixture",
  });
  const count = await Incident.countDocuments();
  await expect(seed({ DEMO_ENGINEER_EMAIL: pending.email })).rejects.toMatchObject({
    stderr: expect.stringContaining("must reference an approved account"),
  });
  expect((await User.findById(pending._id)).status).toBe("PENDING");
  expect(await Incident.countDocuments()).toBe(count);
}, 15000);
