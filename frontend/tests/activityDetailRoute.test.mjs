import assert from "node:assert/strict";
import { it } from "node:test";

import React from "react";
import Renderer, { act } from "react-test-renderer";

import { loadSource } from "./helpers/loadSource.cjs";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const flush = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

it("the shared detail route records each activity once and shows late-hydrated offline downloads", async (t) => {
  let id = "one";
  const viewed = [];
  const remembered = [];
  const state = {
    activities: [],
    rememberActivity: (activity) => remembered.push(activity.id),
    markViewed: (activityId) => viewed.push(activityId),
  };
  const readParams = () => ({ id });
  const readContext = () => state;
  const { default: Screen } = loadSource("src/app/activity/[id].tsx", {
    "expo-router": { router: { back() {} }, useLocalSearchParams: readParams },
    "react-native": {
      ActivityIndicator: "Spinner",
      View: "View",
      Text: "Text",
      TouchableOpacity: "Button",
      StyleSheet: { create: (value) => value },
    },
    "../../components/ActivityDetail": "ActivityDetail",
    "../../components/NotesScreen": "NotesScreen",
    "../../Context/useActivities": { useActivities: readContext },
    "../../data/mockActivities": { getActivityById: () => undefined },
    "../../services/activityMapper": { mapApiActivityToActivity: (value) => value },
    "../../services/api": {
      activitiesApi: {
        get: async () => {
          throw new Error("Offline");
        },
      },
    },
  });
  let tree;
  await act(async () => {
    tree = Renderer.create(React.createElement(Screen));
    await flush();
  });
  t.after(async () => {
    await act(async () => tree.unmount());
  });
  assert.deepEqual(viewed, []);
  state.activities = [{ id: "one", description: "Saved instructions", isDownloaded: true }];
  await act(async () => {
    tree.update(React.createElement(Screen));
    await flush();
  });
  assert.equal(
    tree.root.findByType("ActivityDetail").props.activity.description,
    "Saved instructions",
  );
  assert.deepEqual(viewed, ["one"]);
  await act(async () => tree.update(React.createElement(Screen)));
  assert.deepEqual(viewed, ["one"]);
  id = "two";
  state.activities.push({ id: "two", description: "Another saved activity" });
  await act(async () => {
    tree.update(React.createElement(Screen));
    await flush();
  });
  assert.deepEqual(viewed, ["one", "two"]);
  assert.deepEqual(remembered, ["one", "two"]);
});
