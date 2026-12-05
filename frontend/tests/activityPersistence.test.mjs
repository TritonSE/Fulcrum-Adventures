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
const one = {
  id: "first",
  title: "First",
  description: "Offline instructions",
  imageUrl: "https://example.com/photo.jpg",
};
const two = { ...one, id: "second", title: "Second" };

async function harness(t) {
  const h = {
    stored: null,
    current: null,
    tree: null,
    notices: [],
    cleanedPhotos: [],
    list: async () => [one, two],
    photo: async () => "first.img",
  };
  h.read = async () => h.stored;
  h.write = async (_key, value) => {
    h.stored = value;
  };
  const context = React.createContext(undefined);
  const { ActivityProvider } = loadSource("src/Context/ActivityContext.tsx", {
    "@react-native-async-storage/async-storage": {
      getItem: (...args) => h.read(...args),
      setItem: (...args) => h.write(...args),
    },
    "react-native": {
      AppState: {
        currentState: "active",
        addEventListener: (_event, fn) => {
          h.appState = fn;
          return { remove() {} };
        },
      },
    },
    "../data/mockActivities": { getActivityById: () => undefined },
    "../services/activityMapper": { mapApiActivityToActivity: (value) => value },
    "../services/api": { activitiesApi: { listAll: () => h.list() } },
    "../services/activityDownloads": {
      downloadActivityPhoto: (...args) => h.photo(...args),
      removeDownloadedPhoto: (path) => h.cleanedPhotos.push(path),
    },
    "../utils/activityState": loadSource("src/utils/activityState.ts"),
    "../utils/toast": { showToast: (message) => h.notices.push(message) },
    "./activityContextValue": { ActivityContext: context },
  });
  function Observer() {
    const value = React.use(context);
    React.useEffect(() => {
      h.current = value;
    }, [value]);
    return null;
  }
  h.mount = async () => {
    await act(async () => {
      h.tree = Renderer.create(
        React.createElement(ActivityProvider, null, React.createElement(Observer)),
      );
      await flush();
    });
    await act(flush);
  };
  h.close = async () => {
    if (h.tree)
      await act(async () => {
        h.tree.unmount();
        h.tree = null;
      });
  };
  h.action = async (fn) => {
    await act(async () => {
      await fn(h.current);
      await flush();
    });
  };
  t.after(h.close);
  await h.mount();
  return h;
}

it("downloaded instructions and photo paths survive an offline restart", async (t) => {
  const h = await harness(t);
  await h.action((value) => value.downloadActivity(one));
  assert.deepEqual(JSON.parse(h.stored).downloadedActivityIds, [one.id]);
  await h.close();
  h.list = async () => {
    throw new Error("Offline");
  };
  await h.mount();
  const activity = h.current.activities.find((value) => value.id === one.id);
  assert.equal(activity.description, one.description);
  assert.equal(activity.isDownloaded, true);
  assert.equal(activity.downloadedImagePath, "first.img");
});

it("a separately fetched activity can be downloaded and bookmarked", async (t) => {
  const h = await harness(t);
  const outsideList = { ...one, id: "outside-list" };
  await h.action((value) => value.downloadActivity(outsideList));
  await h.action((value) => value.toggleSaved(outsideList.id));
  assert.equal(
    h.current.activities.find((value) => value.id === outsideList.id).isDownloaded,
    true,
  );
  assert.deepEqual(JSON.parse(h.stored).savedActivityIds, [outsideList.id]);
});

it("failed storage rejects the download without setting its saved flag and allows retry", async (t) => {
  const h = await harness(t);
  const workingWrite = h.write;
  h.write = async () => {
    throw new Error("Storage full");
  };
  await h.action((value) => assert.rejects(value.downloadActivity(one), /Storage full/));
  assert.equal(Boolean(h.current.activities[0].isDownloaded), false);
  assert.deepEqual(JSON.parse(h.stored).downloadedActivityIds, []);
  assert.deepEqual(h.cleanedPhotos, ["first.img"]);
  h.write = workingWrite;
  await h.action((value) => value.downloadActivity(one));
  assert.equal(h.current.activities[0].isDownloaded, true);
});

it("photo failures do not claim a complete offline download", async (t) => {
  const h = await harness(t);
  h.photo = async () => {
    throw new Error("Photo unavailable");
  };
  await h.action((value) => assert.rejects(value.downloadActivity(one), /Photo unavailable/));
  assert.deepEqual(JSON.parse(h.stored).downloadedActivityIds, []);
  assert.equal(Boolean(h.current.activities[0].isDownloaded), false);
});

it("download saves while catalog refresh is pending and survives its later response", async (t) => {
  const h = await harness(t);
  let finishRefresh;
  h.list = () =>
    new Promise((resolve) => {
      finishRefresh = resolve;
    });
  let refresh;
  await h.action((value) => {
    refresh = value.refreshActivities();
  });
  assert.equal(h.current.isLoadingActivities, true);
  await h.action((value) => value.downloadActivity(one));
  assert.deepEqual(JSON.parse(h.stored).downloadedActivityIds, [one.id]);
  await h.action(async () => {
    finishRefresh([one, two]);
    await refresh;
  });
  assert.equal(h.current.activities[0].downloadedImagePath, "first.img");
  assert.deepEqual(JSON.parse(h.stored).downloadedActivityIds, [one.id]);
});

it("bookmark order survives foreground refresh and a fresh launch", async (t) => {
  const h = await harness(t);
  await h.action((value) => {
    value.toggleSaved(one.id);
    value.toggleSaved(two.id);
  });
  await h.action((value) => value.reorderBookmarks([...value.bookmarkedActivities].reverse()));
  await h.action(() => {
    h.appState("background");
    h.appState("active");
  });
  assert.deepEqual(
    h.current.bookmarkedActivities.map((value) => value.id),
    [two.id, one.id],
  );
  await h.close();
  await h.mount();
  assert.deepEqual(
    h.current.bookmarkedActivities.map((value) => value.id),
    [two.id, one.id],
  );
});

it("history retains newly opened activities through refresh and offline restart", async (t) => {
  const h = await harness(t);
  const detail = { ...one, id: "opened-from-search" };
  await h.action((value) => {
    value.rememberActivity(detail);
    value.markViewed(detail.id);
  });
  await h.action((value) => value.refreshActivities());
  const timestamp = h.current.activities.find((value) => value.id === detail.id).lastViewedAt;
  assert.equal(typeof timestamp, "number");
  await h.close();
  h.list = async () => {
    throw new Error("Offline");
  };
  await h.mount();
  assert.equal(
    h.current.activities.find((value) => value.id === detail.id).lastViewedAt,
    timestamp,
  );
});

it("changes during a pending download write are preserved and writes stay serialized", async (t) => {
  const h = await harness(t);
  const workingWrite = h.write;
  let releaseWrite;
  let writeCount = 0;
  h.write = async (...args) => {
    writeCount++;
    await new Promise((resolve) => {
      releaseWrite = resolve;
    });
    h.write = workingWrite;
    await workingWrite(...args);
  };
  let download;
  await h.action((value) => {
    download = value.downloadActivity(one);
  });
  assert.equal(Boolean(h.current.activities[0].isDownloaded), false);
  await h.action((value) => {
    value.toggleSaved(two.id);
    value.createPlaylist("During download", "blue");
  });
  assert.equal(writeCount, 1);
  await h.action(async () => {
    releaseWrite();
    await download;
  });
  const saved = JSON.parse(h.stored);
  assert.deepEqual(saved.downloadedActivityIds, [one.id]);
  assert.deepEqual(saved.savedActivityIds, [two.id]);
  assert.equal(saved.playlists[0].name, "During download");
});

it("ordinary persistence failures are reported without unhandled rejections", async (t) => {
  const h = await harness(t);
  h.write = async () => {
    throw new Error("Storage full");
  };
  await h.action((value) => value.toggleSaved(one.id));
  assert.match(h.notices.at(-1), /Could not save/);
});
