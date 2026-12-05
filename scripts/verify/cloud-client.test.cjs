"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../../js/cloud-platform.js"), "utf8");

function makeStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    _values: values
  };
}

async function main() {
  const disabledCalls = [];
  const disabledWindow = {
    NOCTURNE_CLOUD_CONFIG: { supabaseUrl: "", anonKey: "" },
    sessionStorage: makeStorage(),
    fetch: async (...args) => { disabledCalls.push(args); throw new Error("fetch must not run while disabled"); }
  };
  vm.runInNewContext(source, { window: disabledWindow, URL });
  assert.equal(disabledWindow.NGCloud.isConfigured(), false);
  assert.equal(disabledWindow.NGCloud.hasSession(), false);
  assert.equal(disabledCalls.length, 0, "disabled cloud must make no network request");

  const calls = [];
  const sessionStorage = makeStorage();
  const configuredWindow = {
    NOCTURNE_CLOUD_CONFIG: {
      supabaseUrl: "https://demo-project.supabase.co",
      anonKey: "public-anon-key"
    },
    sessionStorage,
    fetch: async (url, options) => {
      calls.push({ url: String(url), options });
      if (String(url).includes("/auth/v1/token?grant_type=password")) {
        return {
          ok: true,
          text: async () => JSON.stringify({
            access_token: "test-access",
            refresh_token: "test-refresh",
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            user: { id: "user-1", email: "learner@example.com" }
          })
        };
      }
      if (String(url).includes("/auth/v1/user")) {
        return { ok: true, text: async () => JSON.stringify({ id: "user-1", email: "learner@example.com" }) };
      }
      if (String(url).includes("/rest/v1/learning_events")) {
        return { ok: true, text: async () => "" };
      }
      throw new Error("unexpected endpoint " + url);
    }
  };
  vm.runInNewContext(source, { window: configuredWindow, URL });
  assert.equal(configuredWindow.NGCloud.isConfigured(), true);

  await configuredWindow.NGCloud.signIn("learner@example.com", "not-a-real-password");
  assert.equal(configuredWindow.NGCloud.hasSession(), true);
  assert.equal(sessionStorage._values.has("nocturne-cloud-session-v1"), true);

  await configuredWindow.NGCloud.insertLearningEvent({
    event_type: "quiz_answered",
    feature_key: "daily-question"
  });

  assert.equal(calls.length, 3, "sign-in, user lookup, and one learning event are expected");
  const eventCall = calls[2];
  assert.ok(eventCall.url.includes("/rest/v1/learning_events"));
  assert.equal(eventCall.options.method, "POST");
  assert.equal(eventCall.options.headers.Authorization, "Bearer test-access");
  const eventBody = JSON.parse(eventCall.options.body);
  assert.equal(eventBody[0].user_id, "user-1");
  assert.equal(eventBody[0].event_type, "quiz_answered");
  assert.equal(eventBody[0].feature_key, "daily-question");
  assert.equal(Object.prototype.hasOwnProperty.call(eventBody[0], "source_code"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(eventBody[0], "password"), false);

  await configuredWindow.NGCloud.insertLearningEvent({
    event_type: "source_uploaded",
    feature_key: "must-be-rejected"
  });
  assert.equal(calls.length, 3, "unknown event types must not be sent");

  console.log("ok  cloud client: default-off, session storage, Supabase auth and metadata-only events");
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
