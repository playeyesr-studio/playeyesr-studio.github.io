import assert from "node:assert/strict";
import { describe, it } from "node:test";
import worker from "../src/index.mjs";

const origin = "https://playeyesr-studio.github.io";
const testEnv = (counter = { count: 0 }) => ({
  SITE_ORIGIN: origin,
  MISMATCH_ACCESS_CODE: "mismatch-test-code-7fx9-plum",
  TURTLE_ACCESS_CODE: "turtle-test-code-4wq2-teal",
  MISMATCH_ITCH_URL: "https://playeyesr.itch.io/mismatch-sniper?secret=placeholder-test-only",
  TURTLE_ITCH_URL: "https://playeyesr.itch.io/peculiar-turtle-room?secret=placeholder-test-only",
  ACCESS_RATE_LIMITER: {
    async limit() {
      counter.count += 1;
      return { success: counter.count <= 5 };
    },
  },
});

function post(game, code, env = testEnv(), requestOrigin = origin) {
  return worker.fetch(new Request(`https://worker.test/access/${game}`, {
    method: "POST",
    headers: {
      Origin: requestOrigin,
      "Content-Type": "application/json",
      "CF-Connecting-IP": "192.0.2.1",
    },
    body: JSON.stringify({ code }),
  }), env);
}

describe("private demo access Worker", () => {
  it("rejects an invalid access code", async () => {
    const response = await post("mismatch-sniper", "wrong");
    assert.equal(response.status, 401);
    assert.match((await response.json()).error, /invalid or expired/i);
  });

  it("opens the Mismatch Sniper destination only for its approved code", async () => {
    const response = await post("mismatch-sniper", "mismatch-test-code-7fx9-plum");
    assert.equal(response.status, 200);
    assert.equal((await response.json()).redirect, testEnv().MISMATCH_ITCH_URL);
  });

  it("keeps the Turtle destination separate from Mismatch Sniper", async () => {
    const response = await post("peculiar-turtle-rooms", "turtle-test-code-4wq2-teal");
    assert.equal(response.status, 200);
    assert.equal((await response.json()).redirect, testEnv().TURTLE_ITCH_URL);
  });

  it("rejects using one game's code for the other game", async () => {
    const response = await post("peculiar-turtle-rooms", "mismatch-test-code-7fx9-plum");
    assert.equal(response.status, 401);
  });

  it("rejects requests from other origins", async () => {
    const response = await post("mismatch-sniper", "mismatch-test-code-7fx9-plum", testEnv(), "https://example.com");
    assert.equal(response.status, 403);
  });

  it("limits repeated attempts", async () => {
    const env = testEnv();
    for (let attempt = 0; attempt < 5; attempt += 1) await post("mismatch-sniper", "wrong", env);
    const response = await post("mismatch-sniper", "mismatch-test-code-7fx9-plum", env);
    assert.equal(response.status, 429);
  });

  it("fails closed when a demo secret is missing", async () => {
    const env = testEnv();
    delete env.TURTLE_ITCH_URL;
    const response = await post("peculiar-turtle-rooms", "turtle-test-code-4wq2-teal", env);
    assert.equal(response.status, 503);
  });

  it("rejects a target that points at a different game", async () => {
    const env = testEnv();
    env.TURTLE_ITCH_URL = "https://playeyesr.itch.io/mismatch-sniper?secret=placeholder-test-only";
    const response = await post("peculiar-turtle-rooms", "turtle-test-code-4wq2-teal", env);
    assert.equal(response.status, 503);
  });
});
