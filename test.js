"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { respond, fixture } = require("./routing.js");

function request(intent, changes = {}) {
  return { intent, verified: true, ...changes };
}

test("unverified and third-party requests make zero lookups", () => {
  let calls = 0;
  for (const language of ["en", "ar"]) {
    for (const verified of [true, false, "true", 1, null, undefined]) {
      for (const intent of ["other", "unknown", "balance", "dispute"]) {
        if (verified === true && ["balance", "dispute"].includes(intent)) continue;
        const result = respond({ verified, intent, language }, () => { calls++; });
        assert.deepEqual(result.evidence, []);
        assert.doesNotMatch(result.message, /\d/);
      }
    }
  }
  assert.equal(calls, 0);
});

test("both languages report exactly the successful actions in all four receipt states", () => {
  for (const language of ["en", "ar"]) {
    for (const hold of [false, true]) {
      for (const review of [false, true]) {
        const calls = [];
        const result = respond(request("dispute", { language }), action => {
          calls.push(action);
          if (!(action === "hold" ? hold : review)) throw new Error("internal detail");
          return fixture()(action);
        });
        assert.deepEqual(calls, ["hold", "review"]);
        assert.deepEqual(result.evidence.map(item => item.ok), [hold, review]);
        assert.equal(/was requested|تم تقديم طلب/.test(result.message), hold);
        assert.equal(/was referred|تم تحويل/.test(result.message), review);
        assert.doesNotMatch(JSON.stringify(result), /internal detail|demo-/);
      }
    }
  }
});

test("an unsupported claim cannot use another action's evidence", () => {
  for (const change of [{ subject: "other" }, { action: "funds" },
    { accepted: "yes" }, { receipt: "  " }, { receipt: null }]) {
    const result = respond(request("dispute"), action => ({ ...fixture()(action), ...change }));
    assert.deepEqual(result.evidence.map(item => item.ok), [false, false]);
  }
});

test("the reply includes only the requested figure and preserves three decimal places", () => {
  const result = respond(request("balance"), action => ({
    ...fixture()(action), limit: 999999, unrelated: "private"
  }));
  assert.equal(result.message, "Your available balance is 62.450 KWD.");
  assert.doesNotMatch(JSON.stringify(result), /999999|private/);
  for (const amount of [0, 3, 1000, 1012]) {
    const { message } = respond(request("balance", {language: "ar"}), action =>
      ({ ...fixture()(action), availableFils: amount }));
    assert.ok(message.includes((amount / 1000).toFixed(3)));
  }
});

test("missing or malformed balance records never produce a figure", () => {
  for (const change of [{ subject: "other" }, { availableFils: -1 },
    { availableFils: 1.5 }, { availableFils: "300" }, { availableFils: Infinity }]) {
    const result = respond(request("balance"), action => ({ ...fixture()(action), ...change }));
    assert.doesNotMatch(result.message, /\d/);
    assert.equal(result.evidence[0].ok, false);
  }
  const missing = respond(request("balance"), fixture("funds"));
  assert.equal(missing.evidence[0].ok, false);
});

test("the public demo's default state models a partial failure", () => {
  const result = respond(request("dispute"), fixture("review"));
  assert.deepEqual(result.evidence.map(item => item.ok), [true, false]);
  assert.equal(result.message, "A temporary card hold was requested. I couldn't confirm a referral for review.");
});
