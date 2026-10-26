export function isValidImageUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * A poster uploaded from the admin, served by the /media/posters route (streamed
 * from the private bucket). The image optimizer can't load that route on the live
 * host (it answers 404 "Error loading source image"), and posters are already
 * resized on upload, so they're shown as-is (`unoptimized`).
 */
export function isUploadedPoster(url: string | null | undefined) {
  return Boolean(url?.startsWith("/media/posters/"));
}
