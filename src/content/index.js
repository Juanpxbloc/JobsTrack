/**
 * Runs the best matching extractor for the current page, with generic fallback.
 */
function runExtraction() {
  const extractors = window.JobsTrackExtractors || {};
  const host = window.location.hostname.toLowerCase();

  let data = { role: "", company: "", platform: "other" };

  if (host.includes("linkedin.com") && typeof extractors.linkedin === "function") {
    data = extractors.linkedin();
  }

  // Fallback to generic extractor if primary fields are empty
  if ((!data.role || !data.company) && typeof extractors.generic === "function") {
    const fallback = extractors.generic();
    data = {
      role: data.role || fallback.role,
      company: data.company || fallback.company,
      platform: data.platform !== "other" ? data.platform : fallback.platform,
    };
  }

  return {
    ...data,
    url: window.location.href,
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "EXTRACT_JOB") {
    try {
      sendResponse({ ok: true, data: runExtraction() });
    } catch (error) {
      sendResponse({ ok: false, error: error?.message || "Extraction failed." });
    }
  }
  return true;
});