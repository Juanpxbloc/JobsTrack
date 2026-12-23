const TRACKING_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "refId",
  "trackingId",
  "trk",
  "fbclid",
  "gclid",
];

/**
 * Normalizes a job posting URL by stripping common tracking parameters and hash fragments.
 * @param {string} rawUrl
 * @returns {string}
 */
export function normalizeUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    for (const param of TRACKING_PARAMS) {
      parsed.searchParams.delete(param);
    }
    parsed.hash = "";
    // Remove trailing slash for consistent deduplication
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return (rawUrl || "").trim();
  }
}

/**
 * Detects the job board platform based on the URL hostname.
 * @param {string} rawUrl
 * @returns {string}
 */
export function detectPlatform(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.includes("linkedin.com")) return "linkedin";
    if (host.includes("indeed.com")) return "indeed";
    if (host.includes("computrabajo.com")) return "computrabajo";
    if (host.includes("magneto365.com")) return "magneto365";
    if (host.includes("getonbrd.com")) return "getonboard";
    if (host.includes("greenhouse.io")) return "greenhouse";
    if (host.includes("lever.co")) return "lever";
    return "other";
  } catch {
    return "other";
  }
}