import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { readEnv } from "../src/config/env.js";
import Incident from "../src/models/Incident.js";
import User from "../src/models/User.js";
import { createUser } from "../src/services/authService.js";

const origin = "http://localhost:5173";
const csrf = { Origin: origin, "X-CSRF-Protection": "1" };
const config = {
  ...readEnv({ NODE_ENV: "test" }, { requireDatabase: false }),
  JWT_SECRET: randomBytes(32).toString("hex"),
};
const app = createApp(config);
const api = "/api/v1";
const password = randomBytes(24).toString("hex");
const run = promisify(execFile);
const engineer = request.agent(app);
const admin = request.agent(app);
let engineerId;
let adminId;
let mongo;

function write(agent, method, path, body = {}) {
  return agent[method](api + path).set(csrf).send(body);
}

function report(title = "Gateway outage", severity = "P1", agent = engineer) {
  return write(agent, "post", "/incidents", {
    title, description: "Requests failed", affectedService: "Gateway", severity,
  });
}

async function assignedIncident() {
  const { body: { data } } = await report().expect(201);
  await write(admin, "patch", `/incidents/${data._id}/assign`, { assignedTo: engineerId }).expect(200);
  return `/incidents/${data._id}/status`;
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1" } });
  await connectDatabase(mongo.getUri("opsflow_api_test"));

  const user = await createUser({ name: "Operator", email: "admin@example.test", password }, "ADMIN");
  adminId = user.id;
  await write(admin, "post", "/auth/login", { email: "admin@example.test", password }).expect(200);
  const { body } = await write(engineer, "post", "/auth/register", {
    name: "Engineer", email: "engineer@example.test", password,
  }).expect(201);
  engineerId = body.data._id;
}, 180000);

afterEach(async () => {
  if (mongo && mongoose.connection.readyState === 1) await Incident.deleteMany({});
});

afterAll(async () => {
  try {
    await disconnectDatabase();
  } finally {
    await mongo?.stop();
  }
});

describe("Authentication API", () => {
  it("registers a normalized engineer, hashes the password and supports login and logout", async () => {
    const agent = request.agent(app);
    const registration = await write(agent, "post", "/auth/register", {
      name: "  New Engineer ",
      email: " NEW@example.test ",
      password,
    }).expect(201);

    expect(registration.body.data).toMatchObject({ name: "New Engineer", email: "new@example.test", role: "ENGINEER" });
    expect(registration.body.data).not.toHaveProperty("passwordHash");
    expect(registration.headers["set-cookie"][0]).toMatch(/HttpOnly.*SameSite=Lax/);
    const storedUser = await User.findById(registration.body.data._id).select("+passwordHash");
    expect(storedUser.passwordHash).toMatch(/^\$2[ab]\$/);
    await agent.get(api + "/auth/me").expect(200);
    await write(agent, "post", "/auth/logout").expect(200);
    await agent.get(api + "/auth/me").expect(401);

    const login = await write(agent, "post", "/auth/login", { email: "NEW@example.test", password }).expect(200);
    expect(login.body.data).not.toHaveProperty("passwordHash");
    await agent.get(api + "/auth/me").expect(200);
  });

  it("enforces normalized email uniqueness while registrations race", async () => {
    const client = request(app);
    const results = await Promise.all([
      write(client, "post", "/auth/register", { name: "First", email: " Race@Example.Test ", password }),
      write(client, "post", "/auth/register", { name: "Second", email: "race@example.test", password }),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments({ email: "race@example.test" })).toBe(1);
  });

  it("returns the same error for a wrong password and an unknown email", async () => {
    const client = request(app);
    const wrong = await write(client, "post", "/auth/login", { email: "engineer@example.test", password: "wrong" }).expect(401);
    const unknown = await write(client, "post", "/auth/login", { email: "unknown@example.test", password }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it("requires authentication and rejects role escalation", async () => {
    const client = request(app);
    await client.get(api + "/incidents").expect(401);
    await client.get(api + "/dashboard/stats").expect(401);
    await write(client, "post", "/auth/register", {
      name: "Attempt", email: "attempt@example.test", password, role: "ADMIN",
    }).expect(400);
    await engineer.get(api + "/users").expect(403);
    const { body } = await admin.get(api + "/users").expect(200);
    expect(body.data).toEqual(expect.arrayContaining([expect.objectContaining({ _id: engineerId })]));
    expect(body.data.every((user) => user.role === "ENGINEER" && !("passwordHash" in user))).toBe(true);
  });

  it("rejects writes without the CSRF header or with an untrusted origin", async () => {
    await engineer.post(api + "/incidents").send({}).expect(403);
    await engineer.post(api + "/auth/logout")
      .set({ ...csrf, Origin: "https://untrusted.example" }).send({}).expect(403);
    await engineer.get(api + "/auth/me").expect(200);
  });

  it("limits login attempts", async () => {
    const client = request(createApp(config));
    for (let attempt = 0; attempt < 10; attempt++) {
      await write(client, "post", "/auth/login", { email: "invalid" }).expect(400);
    }
    await write(client, "post", "/auth/login", { email: "invalid" }).expect(429);
  });

  it("sets a Secure host-only cookie in production", async () => {
    const production = request(createApp({
      ...config, NODE_ENV: "production", CLIENT_URL: "https://opsflow.example.test",
    }));
    const response = await production.post(api + "/auth/login")
      .set({ ...csrf, Origin: "https://opsflow.example.test" })
      .send({ email: "engineer@example.test", password }).expect(200);
    const [cookie] = response.headers["set-cookie"];
    expect(cookie).toMatch(/^__Host-opsflow_session=/);
    expect(cookie).toMatch(/Path=\/;.*HttpOnly; Secure; SameSite=Lax/);
    expect(cookie).not.toContain("Domain=");
  });

  it("seeds an admin through the CLI and refuses an existing engineer email", async () => {
    const env = {
      ...process.env,
      NODE_ENV: "test",
      CLIENT_URL: origin,
      MONGODB_URI: mongo.getUri("opsflow_api_test"),
      JWT_SECRET: config.JWT_SECRET,
      ADMIN_NAME: "Seeded Admin",
      ADMIN_EMAIL: "engineer@example.test",
      ADMIN_PASSWORD: password,
    };
    const args = ["src/seedAdmin.js"];
    await expect(run(process.execPath, args, { env })).rejects.toMatchObject({
      code: 1, stderr: expect.stringContaining("Email is already registered"),
    });
    expect((await User.findById(engineerId)).role).toBe("ENGINEER");
    env.ADMIN_EMAIL = "seeded-admin@example.test";
    const { stdout } = await run(process.execPath, args, { env });
    expect(stdout).toContain("Administrator created");
    const { body } = await write(request(app), "post", "/auth/login", {
      email: env.ADMIN_EMAIL, password,
    }).expect(200);
    expect(body.data.role).toBe("ADMIN");
  });
});

describe("Incidents API", () => {
  it("creates an incident and retrieves it by either identifier", async () => {
    const { body: { data } } = await report().expect(201);
    expect(data).toMatchObject({ status: "OPEN", reportedBy: engineerId, assignedTo: null });
    expect(data.incidentId).toMatch(/^INC-[A-F0-9]{24}$/);
    expect(data.activityHistory).toMatchObject([{ type: "CREATED", actor: engineerId }]);
    await admin.get(`${api}/incidents/${data._id}`).expect(200);
    const detail = await engineer.get(`${api}/incidents/${data.incidentId}`).expect(200);
    expect(detail.body.data).toEqual({
      ...data,
      activityHistory: [{ ...data.activityHistory[0], actor: { _id: engineerId, name: "Engineer" } }],
    });
  });

  it("limits assignment to admins and requires an existing engineer", async () => {
    const { body: { data } } = await report().expect(201);
    const path = `/incidents/${data._id}/assign`;
    await write(engineer, "patch", path, { assignedTo: engineerId }).expect(403);
    await write(admin, "patch", path, { assignedTo: new mongoose.Types.ObjectId().toString() }).expect(404);
    await write(admin, "patch", path, { assignedTo: adminId }).expect(400);
    const assigned = await write(admin, "patch", path, { assignedTo: engineerId }).expect(200);
    expect(assigned.body.data.activityHistory.at(-1)).toMatchObject({
      type: "ASSIGNED", assignee: engineerId,
    });
    expect(assigned.body.data.activityHistory.at(-1).actor).toEqual({ _id: adminId, name: "Operator" });
  });

  it("exposes only the assigning administrator's ID and name to engineers", async () => {
    const path = (await assignedIncident()).replace("/status", "");
    await engineer.get(api + "/users").expect(403);
    const { body: { data } } = await engineer.get(api + path).expect(200);
    const assignment = data.activityHistory.find(({ type }) => type === "ASSIGNED");
    expect(assignment.actor).toEqual({ _id: adminId, name: "Operator" });
  });

  it("returns a null actor for a missing user reference", async () => {
    const { body: { data } } = await report().expect(201);
    await Incident.updateOne({ _id: data._id }, {
      $set: { "activityHistory.0.actor": new mongoose.Types.ObjectId() },
    });
    const path = `/incidents/${data._id}`;
    const detail = await engineer.get(api + path).expect(200);
    expect(detail.body.data.activityHistory[0].actor).toBeNull();
    const updated = await write(admin, "patch", path + "/assign", { assignedTo: engineerId }).expect(200);
    expect(updated.body.data.activityHistory[0].actor).toBeNull();
  });

  it("enforces lifecycle permissions, transition order, resolution notes and closure", async () => {
    const { body: { data } } = await report().expect(201);
    const base = `/incidents/${data._id}`;
    await write(engineer, "patch", base + "/status", { status: "IN_PROGRESS" }).expect(403);
    await write(admin, "patch", base + "/assign", { assignedTo: engineerId }).expect(200);
    await write(engineer, "patch", base + "/status", { status: "RESOLVED", resolutionNotes: "Fixed" }).expect(409);
    await write(engineer, "patch", base + "/status", { status: "IN_PROGRESS" }).expect(200);
    await write(engineer, "patch", base + "/status", { status: "RESOLVED" }).expect(400);
    const resolved = await write(engineer, "patch", base + "/status", { status: "RESOLVED", resolutionNotes: "Fixed" }).expect(200);
    expect(resolved.body.data.resolvedAt).toBeTruthy();
    expect(resolved.body.data.activityHistory.at(-1).actor).toEqual({ _id: engineerId, name: "Engineer" });
    await write(engineer, "patch", base + "/status", { status: "CLOSED" }).expect(403);
    const closed = await write(admin, "patch", base + "/status", { status: "CLOSED" }).expect(200);
    expect(closed.body.data.closedAt).toBeTruthy();
    expect(closed.body.data.activityHistory).toHaveLength(5);
    await write(admin, "patch", base + "/assign", { assignedTo: engineerId }).expect(409);
    await write(admin, "patch", base + "/status", { status: "OPEN" }).expect(409);
  });

  it("rejects competing status updates without duplicating history", async () => {
    const path = await assignedIncident();
    const responses = await Promise.all([
      write(engineer, "patch", path, { status: "IN_PROGRESS" }),
      write(admin, "patch", path, { status: "IN_PROGRESS" }),
    ]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    const response = await engineer.get(api + path.replace("/status", "")).expect(200);
    expect(response.body.data.activityHistory).toHaveLength(3);
  });

  it("combines filters, searches indexed titles and IDs, and paginates in stable order", async () => {
    const first = await report("Gateway outage East").expect(201);
    const second = await report("Gateway outage West").expect(201);
    await report("Gateway degradation", "P2").expect(201);
    const id = first.body.data._id;
    await write(admin, "patch", `/incidents/${id}/assign`, { assignedTo: engineerId }).expect(200);
    const path = api + "/incidents?search=gateway&status=OPEN&severity=P1&limit=1&sort=oldest";
    const page1 = await engineer.get(path).expect(200);
    expect(page1.body.pagination).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });
    expect(page1.body.data[0]._id).toBe(id);
    await engineer.get(path + "&page=2").expect(200).expect(({ body }) => {
      expect(body.data[0]._id).toBe(second.body.data._id);
    });
    await engineer.get(path + "&assignedToMe=true").expect(200).expect(({ body }) => {
      expect(body.pagination.total).toBe(1);
    });
    await engineer.get(api + "/incidents").query({ search: first.body.data.incidentId }).expect(200).expect(({ body }) => {
      expect(body.data.map((incident) => incident._id)).toEqual([id]);
    });
    await engineer.get(api + "/incidents?limit=101").expect(400);
  });

  it("aggregates dashboard totals, severity and recent incidents", async () => {
    const path = await assignedIncident();
    await write(engineer, "patch", path, { status: "IN_PROGRESS" }).expect(200);
    await report("Background jobs", "P3").expect(201);
    const { body: { data } } = await engineer.get(api + "/dashboard/stats").expect(200);
    expect(data).toMatchObject({
      total: 2, open: 1, inProgress: 1, resolved: 0, closed: 0, critical: 1,
      assignedToMe: 1, severityDistribution: { P1: 1, P2: 0, P3: 1, P4: 0 },
    });
    expect(data.recentIncidents.map(({ title }) => title)).toEqual(["Background jobs", "Gateway outage"]);
  });
});
