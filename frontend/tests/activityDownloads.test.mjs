import assert from "node:assert/strict";
import { it } from "node:test";

import { loadSource } from "./helpers/loadSource.cjs";

function photoHarness() {
  const files = new Map();
  const paths = { document: "file:///first-install/Documents" };
  let downloadCount = 0;
  let failDownload = false;
  class File {
    constructor(...parts) {
      this.uri = parts.join("/");
    }
    get exists() {
      return files.has(this.uri);
    }
    get size() {
      return files.get(this.uri)?.length ?? 0;
    }
    delete() {
      files.delete(this.uri);
    }
    static async downloadFileAsync(url, destination) {
      downloadCount++;
      files.set(destination.uri, "photo bytes");
      if (failDownload) throw new Error("Connection lost");
      return destination;
    }
  }
  class Directory {
    create() {}
  }
  const service = loadSource("src/services/activityDownloads.ts", {
    "expo-file-system": { File, Directory, Paths: paths },
  });
  return {
    ...service,
    files,
    paths,
    get downloadCount() {
      return downloadCount;
    },
    fail() {
      failDownload = true;
    },
  };
}

it("photos use persistent documents and resolve again after the iOS sandbox path changes", async () => {
  const h = photoHarness();
  const activity = { id: "one", imageUrl: "https://example.com/photo.jpg" };
  const path = await h.downloadActivityPhoto(activity);
  const downloaded = { ...activity, downloadedImagePath: path };
  const originalUri = h.getActivityImageUri(downloaded);
  assert.match(originalUri, /^file:\/\/\/first-install\/Documents\/activity-photos\//);
  assert.equal(path.includes("/"), false);
  h.paths.document = "file:///updated-install/Documents";
  h.files.set(`${h.paths.document}/activity-photos/${path}`, h.files.get(originalUri));
  h.files.delete(originalUri);
  assert.match(h.getActivityImageUri(downloaded), /^file:\/\/\/updated-install\//);
  await h.downloadActivityPhoto(downloaded);
  assert.equal(h.downloadCount, 1);
});

it("failed photo downloads clean up partial files and remain retryable", async () => {
  const h = photoHarness();
  h.fail();
  await assert.rejects(
    h.downloadActivityPhoto({ id: "one", imageUrl: "https://example.com/photo.jpg" }),
    /Connection lost/,
  );
  assert.equal(h.files.size, 0);
});

it("activities without a photo still save text and missing files fall back to their remote URL", async () => {
  const h = photoHarness();
  assert.equal(await h.downloadActivityPhoto({ id: "one" }), undefined);
  assert.equal(h.downloadCount, 0);
  assert.equal(
    h.getActivityImageUri({
      downloadedImagePath: "missing.img",
      imageUrl: "https://example.com/photo.jpg",
    }),
    "https://example.com/photo.jpg",
  );
});
