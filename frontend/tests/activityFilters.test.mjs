import assert from "node:assert/strict";
import { it } from "node:test";

import { matchesActivityFilter, matchesEnvironment } from "../src/utils/activityFilters.ts";

const activity = {
  title: "Human Knot",
  description: "Work together to untangle the group.",
  environment: "Blacktop",
  environments: ["Blacktop", "Gym/MPR"],
};

it("both search and category filtering accept secondary environments", () => {
  assert.equal(matchesEnvironment(activity, ["Gym/MPR"]), true);
  assert.equal(matchesActivityFilter(activity, { environment: ["Gym/MPR"] }, ""), true);
  assert.equal(matchesEnvironment(activity, ["Field"]), false);
  assert.equal(matchesEnvironment(activity, ["Any Environment"]), true);
  assert.equal(matchesEnvironment({ environment: "Gym/MPR" }, ["Gym/MPR"]), true);
});

it("search ignores surrounding whitespace and case without admitting unrelated results", () => {
  assert.equal(matchesActivityFilter(activity, {}, "  HUMAN KNOT  "), true);
  assert.equal(matchesActivityFilter(activity, {}, "  untangle  "), true);
  assert.equal(matchesActivityFilter(activity, {}, "  "), true);
  assert.equal(matchesActivityFilter(activity, {}, "parachute"), false);
});
