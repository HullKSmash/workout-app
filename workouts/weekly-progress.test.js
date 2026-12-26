import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  getCurrentWeekKey,
  loadWeeklyCount,
  saveWeeklyCount,
} from "./weekly-progress.js";

// Minimal browser: one shared parent-domain cookie jar, plus localStorage that
// is separate for each subdomain, as in production.
let jar;
let stores;

function visit(hostname) {
  const store = (stores[hostname] ??= new Map());
  globalThis.location = { hostname, protocol: "https:" };
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

const RUN = "run.setgostrength.com";
const EQUESTRIAN = "equestrian.setgostrength.com";
const week = getCurrentWeekKey();

beforeEach(() => {
  jar = new Map();
  stores = {};
  globalThis.document = {
    get cookie() {
      return [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    set cookie(str) {
      const pair = str.split(";")[0];
      const eq = pair.indexOf("=");
      jar.set(pair.slice(0, eq), pair.slice(eq + 1));
    },
  };
  visit(RUN);
});

test("starts at zero", () => {
  assert.equal(loadWeeklyCount(), 0);
});

test("a check on one subdomain shows on another", () => {
  saveWeeklyCount(1);
  visit(EQUESTRIAN);
  assert.equal(loadWeeklyCount(), 1);
});

test("removing a check on one subdomain removes it on another", () => {
  saveWeeklyCount(2);
  visit(EQUESTRIAN);
  saveWeeklyCount(1);
  visit(RUN);
  assert.equal(loadWeeklyCount(), 1);
});

test("a count from another week does not carry over", () => {
  jar.set("setgo.weeklyCount", encodeURIComponent('{"2020-W01":3}'));
  assert.equal(loadWeeklyCount(), 0);
});

test("never saves a negative count", () => {
  saveWeeklyCount(-1);
  assert.equal(loadWeeklyCount(), 0);
});

test("malformed stored values read as zero", () => {
  for (const bad of ["nope", "null", "[]", `{"${week}":"x"}`]) {
    jar.set("setgo.weeklyCount", encodeURIComponent(bad));
    assert.equal(loadWeeklyCount(), 0);
  }
});

test("existing per-program checks are added together exactly once", () => {
  localStorage.setItem("run.weeklyCount", JSON.stringify({ [week]: 1 }));
  visit(EQUESTRIAN);
  localStorage.setItem("equestrian.weeklyCount", JSON.stringify({ [week]: 2 }));

  visit(RUN);
  assert.equal(loadWeeklyCount(), 1);
  assert.equal(loadWeeklyCount(), 1);
  visit(EQUESTRIAN);
  assert.equal(loadWeeklyCount(), 3);
  assert.equal(loadWeeklyCount(), 3);
});

test("old per-program checks from earlier weeks are ignored", () => {
  localStorage.setItem("run.weeklyCount", JSON.stringify({ "2020-W01": 3 }));
  assert.equal(loadWeeklyCount(), 0);
});
