window.JobsTrackExtractors = window.JobsTrackExtractors || {};

/**
 * Defensive extractor for LinkedIn job detail pages.
 */
window.JobsTrackExtractors.linkedin = function extractLinkedIn() {
  const roleSelectors = [
    "h1.job-details-jobs-unified-top-card__job-title",
    ".jobs-unified-top-card__job-title",
    ".top-card-layout__title",
    "h1",
  ];

  const companySelectors = [
    ".job-details-jobs-unified-top-card__company-name a",
    ".job-details-jobs-unified-top-card__company-name",
    ".jobs-unified-top-card__company-name a",
    ".topcard__org-name-link",
  ];

  const pickText = (selectors) => {
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      const text = el?.textContent?.trim();
      if (text) return text;
    }
    return "";
  };

  const role = pickText(roleSelectors);
  const company = pickText(companySelectors);

  return {
    role,
    company,
    platform: "linkedin",
  };
};