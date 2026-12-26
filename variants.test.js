import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { portalHref, resolveVariant, VARIANTS } from "./variants.js";

function visit(url) {
  globalThis.window = { location: new URL(url) };
}

afterEach(() => {
  delete globalThis.window;
});

// Follow the portal link from `url` and report the variant it lands on.
function variantAfterPortalLink(url) {
  visit(url);
  visit(new URL(portalHref(), url).href);
  return resolveVariant();
}

for (const url of [
  "https://run.setgostrength.com/",
  "https://paul.setgostrength.com/",
  "https://equestrian.setgostrength.com/",
  "https://setgostrength.com/?variant=functional",
  "https://run.setgostrength.com/?variant=functional",
  "https://workout-app.vercel.app/?variant=run",
  "http://localhost:5173/?variant=equestrian",
  "http://run.localhost:5173/",
]) {
  test(`portal link from ${url} reaches the portal`, () => {
    assert.equal(variantAfterPortalLink(url), VARIANTS.default);
  });
}

test("portal link drops the variant subdomain and keeps the port", () => {
  visit("https://run.setgostrength.com/");
  assert.equal(portalHref(), "https://setgostrength.com/");
  visit("http://run.localhost:5173/");
  assert.equal(portalHref(), "http://localhost:5173/");
});
