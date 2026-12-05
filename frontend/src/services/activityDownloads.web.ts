import type { Activity } from "../types/activity";

export function getActivityImageUri(activity: Activity): string | undefined {
  return activity.imageUrl;
}

export async function downloadActivityPhoto(_activity: Activity): Promise<string | undefined> {
  throw new Error("Offline downloads are available in the mobile app.");
}

export function removeDownloadedPhoto(_path: string) {}
