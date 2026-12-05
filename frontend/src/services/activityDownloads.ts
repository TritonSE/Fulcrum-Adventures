import { Directory, File, Paths } from "expo-file-system";

import type { Activity } from "../types/activity";

function photoFile(path: string) {
  // Store only a filename: iOS can change the app's absolute directory after an update.
  return new File(Paths.document, "activity-photos", path);
}

export function getActivityImageUri(activity: Activity): string | undefined {
  if (activity.downloadedImagePath) {
    const file = photoFile(activity.downloadedImagePath);
    if (file.exists) return file.uri;
  }
  return activity.imageUrl;
}

export function removeDownloadedPhoto(path: string) {
  try {
    const file = photoFile(path);
    if (file.exists) file.delete();
  } catch {
    // Cleanup must not hide the original download or storage error.
  }
}

export async function downloadActivityPhoto(activity: Activity): Promise<string | undefined> {
  if (activity.downloadedImagePath && photoFile(activity.downloadedImagePath).exists) {
    return activity.downloadedImagePath;
  }
  if (!activity.imageUrl) return undefined;

  const directory = new Directory(Paths.document, "activity-photos");
  directory.create({ intermediates: true, idempotent: true });
  const name = `${encodeURIComponent(activity.id)}-${Date.now()}.img`;
  const file = photoFile(name);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    await File.downloadFileAsync(activity.imageUrl, file, { signal: controller.signal });
    if (!file.exists || file.size === 0) throw new Error("The activity photo could not be saved.");
    return name;
  } catch (error) {
    // Android may leave a partial file after a failed download.
    removeDownloadedPhoto(name);
    if (controller.signal.aborted) throw new Error("Photo download timed out. Please try again.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
