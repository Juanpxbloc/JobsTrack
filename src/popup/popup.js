import { JOB_STATUSES, STATUS_LABELS, DEFAULT_STATUS } from "../shared/constants.js";
import { detectPlatform } from "../shared/url.js";
import { addJob, findJobByUrl } from "../shared/storage.js";

const form = document.getElementById("jobForm");
const roleInput = document.getElementById("roleInput");
const companyInput = document.getElementById("companyInput");
const urlInput = document.getElementById("urlInput");
const statusSelect = document.getElementById("statusSelect");
const dateInput = document.getElementById("dateInput");
const notesInput = document.getElementById("notesInput");
const platformBadge = document.getElementById("platformBadge");
const duplicateBanner = document.getElementById("duplicateBanner");
const feedbackBanner = document.getElementById("feedbackBanner");
const saveBtn = document.getElementById("saveBtn");
const openDashboardBtn = document.getElementById("openDashboardBtn");

function populateStatuses() {
  statusSelect.innerHTML = "";
  for (const status of JOB_STATUSES) {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = STATUS_LABELS[status] || status;
    if (status === DEFAULT_STATUS) option.selected = true;
    statusSelect.appendChild(option);
  }
}

function getTodayDateString() {
  return new Date().toISOString().split("T")[0];
}

function showFeedback(message, type = "success") {
  feedbackBanner.textContent = message;
  feedbackBanner.className = `banner banner-${type}`;
}

function updatePlatformBadge(url) {
  const platform = detectPlatform(url);
  platformBadge.textContent = platform === "other" ? "Manual / Web" : platform;
}

async function checkDuplicate(url) {
  if (!url) {
    duplicateBanner.classList.add("hidden");
    return;
  }
  const existing = await findJobByUrl(url);
  duplicateBanner.classList.toggle("hidden", !existing);
}

async function init() {
  populateStatuses();
  dateInput.value = getTodayDateString();

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url) return;

    urlInput.value = tab.url;
    updatePlatformBadge(tab.url);
    await checkDuplicate(tab.url);

    // Attempt automatic extraction via content script; fall back silently if unavailable
    if (tab.id && /^https?:\/\//.test(tab.url)) {
      try {
        const response = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_JOB" });
        if (response?.ok && response.data) {
          if (response.data.role) roleInput.value = response.data.role;
          if (response.data.company) companyInput.value = response.data.company;
          if (response.data.platform) {
            platformBadge.textContent =
              response.data.platform === "other" ? "Manual / Web" : response.data.platform;
          }
        }
      } catch {
        // Content script is not injected on this domain; manual input remains ready
      }
    }
  } catch {
    platformBadge.textContent = "Manual";
  }
}

urlInput.addEventListener("input", () => {
  updatePlatformBadge(urlInput.value);
});

urlInput.addEventListener("blur", () => {
  checkDuplicate(urlInput.value);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  feedbackBanner.classList.add("hidden");

  const role = roleInput.value.trim();
  const company = companyInput.value.trim();
  const url = urlInput.value.trim();

  if (!role || !company || !url) {
    showFeedback("Please fill in Job Title, Company, and Posting URL.", "error");
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = "Saving…";

  try {
    const appliedAt = dateInput.value
      ? new Date(`${dateInput.value}T12:00:00`).toISOString()
      : new Date().toISOString();

    await addJob({
      role,
      company,
      url,
      status: statusSelect.value,
      appliedAt,
      notes: notesInput.value.trim(),
    });

    showFeedback("Application saved to local storage.", "success");
    duplicateBanner.classList.remove("hidden");
    saveBtn.textContent = "Saved!";
    setTimeout(() => {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save Application";
    }, 1200);
  } catch (error) {
    showFeedback(error?.message || "Failed to save application.", "error");
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Application";
  }
});

openDashboardBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html") });
});

init();