import assert from "node:assert/strict";
import { it } from "node:test";

import { matchesActivityFilter, matchesEnvironment } from "../src/utils/activityFilters.ts";

import { loadSource } from "./helpers/loadSource.cjs";

const activity = {
  title: "Human Knot",
  description: "Work together to untangle the group.",
  environment: "Blacktop",
  environments: ["Blacktop", "Gym/MPR"],
};

it("API mapping retains every environment for downstream filters", () => {
  const { mapApiActivityToActivity } = loadSource("src/services/activityMapper.ts", {
    "./api": { API_BASE_URL: "https://example.com" },
  });
  const mapped = mapApiActivityToActivity({
    _id: "one",
    title: "Human Knot",
    overview: "Untangle the group",
    environment: ["Blacktop", "Gym/MPR"],
    category: ["Team Challenge"],
    gradeRange: { min: 3, max: 12 },
    groupSize: { min: 5, max: 15 },
    duration: "5-15 min",
    materials: [],
    facilitateSections: [],
    selTags: [],
  });
  assert.deepEqual(mapped.environments, ["Blacktop", "Gym/MPR"]);
  assert.equal(matchesActivityFilter(mapped, { environment: ["Gym/MPR"] }, ""), true);
});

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
