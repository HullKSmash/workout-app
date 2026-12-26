import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { portalHref, resolveVariant, variantHref, VARIANTS } from "./variants.js";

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
  "https://functional.setgostrength.com/",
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

for (const key of ["run", "paul", "equestrian", "functional"]) {
  test(`${key} card links to its own subdomain, which opens ${key}`, () => {
    visit("https://www.setgostrength.com/");
    const href = variantHref(key);
    assert.equal(href, `https://${key}.setgostrength.com/`);
    visit(href);
    assert.equal(resolveVariant(), VARIANTS[key]);
  });
}
