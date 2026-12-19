import { describe, it, expect } from "vitest";
import request from "supertest";

import app from "../src/app.js";
import { readEnv } from "../src/config/env.js";

describe("Health Check API", () => {

  // Test 1: Check whether the API is running
  it("should return 200 when API is running", async () => {
    const response = await request(app)
      .get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      "OpsFlow API is running"
    );
  });

  // Test 2: Handle unknown routes
  it("should return 404 for unknown routes", async () => {
    const response = await request(app)
      .get("/api/v1/unknown");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "Route not found"
    );
  });

  // Test 3: Reject malformed JSON
  it("should reject malformed JSON", async () => {
    const response = await request(app)
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .send('{"invalid":');

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "Invalid JSON format"
    );
  });

  // Test 4: Reject oversized request bodies
  it("should reject oversized request bodies", async () => {
    const response = await request(app)
      .post("/api/v1/health")
      .send({
        data: "a".repeat(110000),
      });

    expect(response.status).toBe(413);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "Request body too large"
    );
  });

  // Test 5: Reject unsupported content encoding
  it("should reject unsupported encoding", async () => {
    const response = await request(app)
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .set("Content-Encoding", "unsupported")
      .send('{"name":"test"}');

    expect(response.status).toBe(415);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "Unsupported request encoding"
    );
  });

  // Test 6: Reject excessive form parameters
  it("should reject excessive form parameters", async () => {
    const data = {};

    for (let i = 0; i < 101; i++) {
      data[`field${i}`] = "value";
    }

    const response = await request(app)
      .post("/api/v1/health")
      .type("form")
      .send(data);

    expect(response.status).toBe(413);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "Too many request parameters"
    );
  });

  // Test 7: Verify security headers
  it("should include security headers", async () => {
    const response = await request(app)
      .get("/api/v1/health");

    expect(response.status).toBe(200);

    expect(
      response.headers["x-content-type-options"]
    ).toBe("nosniff");

    expect(
      response.headers["x-powered-by"]
    ).toBeUndefined();
  });

  // Test 8: Verify CORS configuration
  it("should include the configured CORS origin", async () => {
    const origin =
      process.env.CLIENT_URL?.trim() ||
      "http://localhost:5173";

    const response = await request(app)
      .get("/api/v1/health")
      .set("Origin", origin);

    expect(response.status).toBe(200);

    expect(
      response.headers["access-control-allow-origin"]
    ).toBe(origin);

    expect(
      response.headers["access-control-allow-credentials"]
    ).toBe("true");
  });

  it("does not grant credentialed CORS access to untrusted origins", async () => {
    const origin = "https://untrusted.example.test";
    const response = await request(app).get("/api/v1/health").set("Origin", origin).expect(200);
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    expect(response.headers["access-control-allow-credentials"]).toBeUndefined();
    const preflight = await request(app).options("/api/v1/incidents")
      .set("Origin", origin).set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "X-CSRF-Protection");
    expect(preflight.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("rejects invalid startup configuration and requires HTTPS in production", () => {
    expect(() => readEnv({ NODE_ENV: "development", PORT: "invalid", JWT_SECRET: "short" }))
      .toThrow(/PORT.*MONGODB_URI.*JWT_SECRET|PORT.*JWT_SECRET.*MONGODB_URI/);
    expect(() => readEnv({
      NODE_ENV: "production", CLIENT_URL: "http://localhost:5173",
      MONGODB_URI: "mongodb://localhost:27017/config_test", JWT_SECRET: "x".repeat(32),
    })).toThrow(/CLIENT_URL/);
  });
});
