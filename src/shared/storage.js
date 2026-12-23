import { STORAGE_KEYS, DEFAULT_STATUS } from "./constants.js";
import { normalizeUrl, detectPlatform } from "./url.js";

function jobKey(id) {
  return `${STORAGE_KEYS.JOB_PREFIX}${id}`;
}

async function getJobIndex() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.JOB_INDEX);
  return Array.isArray(result[STORAGE_KEYS.JOB_INDEX])
    ? result[STORAGE_KEYS.JOB_INDEX]
    : [];
}

/**
 * Returns all saved job applications sorted by appliedAt descending.
 * @returns {Promise<Array<object>>}
 */
export async function getAllJobs() {
  const ids = await getJobIndex();
  if (ids.length === 0) return [];

  const keys = ids.map(jobKey);
  const items = await chrome.storage.local.get(keys);

  return ids
    .map((id) => items[jobKey(id)])
    .filter(Boolean)
    .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
}

/**
 * Finds an existing job application by normalized URL.
 * @param {string} rawUrl
 * @returns {Promise<object|null>}
 */
export async function findJobByUrl(rawUrl) {
  const normalized = normalizeUrl(rawUrl);
  const jobs = await getAllJobs();
  return jobs.find((job) => job.normalizedUrl === normalized) || null;
}

/**
 * Saves a new job application to chrome.storage.local.
 * @param {{ role: string, company: string, url: string, status?: string, appliedAt?: string, notes?: string }} data
 * @returns {Promise<object>}
 */
export async function addJob(data) {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const status = data.status || DEFAULT_STATUS;
  const rawUrl = (data.url || "").trim();

  const record = {
    id,
    role: (data.role || "").trim(),
    company: (data.company || "").trim(),
    url: rawUrl,
    normalizedUrl: normalizeUrl(rawUrl),
    platform: detectPlatform(rawUrl),
    status,
    appliedAt: data.appliedAt || now,
    updatedAt: now,
    notes: (data.notes || "").trim(),
    history: [{ status, at: now }],
  };

  const ids = await getJobIndex();
  ids.push(id);

  await chrome.storage.local.set({
    [jobKey(id)]: record,
    [STORAGE_KEYS.JOB_INDEX]: ids,
  });

  return record;
}

/**
 * Updates an existing job application and appends to status history when status changes.
 * @param {string} id
 * @param {object} patch
 * @returns {Promise<object|null>}
 */
export async function updateJob(id, patch) {
  const key = jobKey(id);
  const result = await chrome.storage.local.get(key);
  const existing = result[key];
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextStatus = patch.status ?? existing.status;
  const history = Array.isArray(existing.history) ? [...existing.history] : [];

  if (nextStatus !== existing.status) {
    history.push({ status: nextStatus, at: now });
  }

  const updated = {
    ...existing,
    ...patch,
    id: existing.id,
    status: nextStatus,
    updatedAt: now,
    history,
  };

  if (patch.url !== undefined) {
    updated.normalizedUrl = normalizeUrl(patch.url);
    updated.platform = detectPlatform(patch.url);
  }

  await chrome.storage.local.set({ [key]: updated });
  return updated;
}

/**
 * Deletes a job application by id.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteJob(id) {
  const ids = await getJobIndex();
  const nextIds = ids.filter((item) => item !== id);

  await chrome.storage.local.remove(jobKey(id));
  await chrome.storage.local.set({ [STORAGE_KEYS.JOB_INDEX]: nextIds });
}

/**
 * Subscribes to real-time changes in chrome.storage.local for job records.
 * @param {(changes: object) => void} callback
 * @returns {() => void} Unsubscribe function
 */
export function subscribeToJobChanges(callback) {
  const listener = (changes, areaName) => {
    if (areaName !== "local") return;
    const hasJobChange = Object.keys(changes).some(
      (key) =>
        key === STORAGE_KEYS.JOB_INDEX || key.startsWith(STORAGE_KEYS.JOB_PREFIX)
    );
    if (hasJobChange) {
      callback(changes);
    }
  };

  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}