window.JobsTrackExtractors = window.JobsTrackExtractors || {};

/**
 * Fallback extractor using JSON-LD (JobPosting), Open Graph tags, and document title.
 */
window.JobsTrackExtractors.generic = function extractGeneric() {
  const result = { role: "", company: "", platform: "other" };

  // 1. Try JSON-LD JobPosting schema
  const scripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent || "{}");
      const items = Array.isArray(parsed) ? parsed : [parsed];
      const posting = items.find((item) => item && item["@type"] === "JobPosting");

      if (posting) {
        if (posting.title) result.role = String(posting.title).trim();
        if (posting.hiringOrganization?.name) {
          result.company = String(posting.hiringOrganization.name).trim();
        }
        if (result.role || result.company) return result;
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // 2. Fallback to Open Graph / document title
  const ogTitle =
    document.querySelector('meta[property="og:title"]')?.getAttribute("content") || "";
  const titleText = (ogTitle || document.title || "").trim();

  if (titleText) {
    const parts = titleText.split(/\s[|\-–—]\s/);
    result.role = (parts[0] || titleText).trim();
    if (parts.length > 1) {
      result.company = parts[1].trim();
    }
  }

  return result;
};