import { JOB_STATUSES, STATUS_LABELS } from "../shared/constants.js";
import {
  getAllJobs,
  updateJob,
  deleteJob,
  addJob,
  subscribeToJobChanges,
} from "../shared/storage.js";

const tbody = document.getElementById("jobsTableBody");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const statTotal = document.getElementById("statTotal");
const statActive = document.getElementById("statActive");
const statInterviews = document.getElementById("statInterviews");
const statOffers = document.getElementById("statOffers");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const importJsonInput = document.getElementById("importJsonInput");
const toast = document.getElementById("toast");

let allJobs = [];
let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 2500);
}

function populateStatusFilter() {
  for (const status of JOB_STATUSES) {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = STATUS_LABELS[status] || status;
    statusFilter.appendChild(option);
  }
}

function formatDate(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function updateStats(jobs) {
  statTotal.textContent = jobs.length;
  statActive.textContent = jobs.filter((j) =>
    ["applied", "in_process", "technical_test", "interview"].includes(j.status)
  ).length;
  statInterviews.textContent = jobs.filter((j) => j.status === "interview").length;
  statOffers.textContent = jobs.filter((j) => j.status === "offer").length;
}

function getFilteredJobs() {
  const query = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;

  return allJobs.filter((job) => {
    const matchesStatus = status === "all" || job.status === status;
    const matchesQuery =
      !query ||
      job.role.toLowerCase().includes(query) ||
      job.company.toLowerCase().includes(query) ||
      (job.notes || "").toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });
}

function renderTable() {
  const jobs = getFilteredJobs();
  tbody.innerHTML = "";

  if (jobs.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  for (const job of jobs) {
    const tr = document.createElement("tr");

    // Role cell
    const roleTd = document.createElement("td");
    const link = document.createElement("a");
    link.href = job.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "role-link";
    link.textContent = job.role || "Untitled Role";
    roleTd.appendChild(link);

    if (job.notes) {
      const noteSpan = document.createElement("span");
      noteSpan.className = "notes-preview";
      noteSpan.textContent = job.notes;
      noteSpan.title = job.notes;
      roleTd.appendChild(noteSpan);
    }

    // Company cell
    const companyTd = document.createElement("td");
    companyTd.textContent = job.company || "—";

    // Platform cell
    const platformTd = document.createElement("td");
    const platformChip = document.createElement("span");
    platformChip.className = "platform-chip";
    platformChip.textContent = job.platform || "other";
    platformTd.appendChild(platformChip);

    // Status cell (editable inline)
    const statusTd = document.createElement("td");
    const select = document.createElement("select");
    select.className = `status-select status-${job.status}`;
    for (const status of JOB_STATUSES) {
      const opt = document.createElement("option");
      opt.value = status;
      opt.textContent = STATUS_LABELS[status] || status;
      if (status === job.status) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener("change", async () => {
      const nextStatus = select.value;
      select.className = `status-select status-${nextStatus}`;
      await updateJob(job.id, { status: nextStatus });
      showToast(`Status updated to ${STATUS_LABELS[nextStatus]}.`);
    });
    statusTd.appendChild(select);

    // Date cell
    const dateTd = document.createElement("td");
    dateTd.className = "date-cell";
    dateTd.textContent = formatDate(job.appliedAt);

    // Actions cell
    const actionsTd = document.createElement("td");
    actionsTd.className = "col-actions";
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-icon-danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", async () => {
      if (!confirm(`Delete "${job.role}" at "${job.company}"?`)) return;
      await deleteJob(job.id);
      showToast("Application deleted.");
    });
    actionsTd.appendChild(deleteBtn);

    tr.append(roleTd, companyTd, platformTd, statusTd, dateTd, actionsTd);
    tbody.appendChild(tr);
  }
}

async function refreshJobs() {
  allJobs = await getAllJobs();
  updateStats(allJobs);
  renderTable();
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeCsv(value) {
  let str = String(value ?? "");
  if (/^[\s]*[=+\-@]/u.test(str) || /^[\t\r\n]/u.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

exportJsonBtn.addEventListener("click", () => {
  const payload = JSON.stringify(allJobs, null, 2);
  downloadFile(payload, `jobstrack-backup-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
  showToast("JSON backup exported.");
});

exportCsvBtn.addEventListener("click", () => {
  const headers = ["Role", "Company", "Platform", "Status", "Applied At", "URL", "Notes"];
  const rows = allJobs.map((j) =>
    [
      escapeCsv(j.role),
      escapeCsv(j.company),
      escapeCsv(j.platform),
      escapeCsv(STATUS_LABELS[j.status] || j.status),
      escapeCsv(j.appliedAt),
      escapeCsv(j.url),
      escapeCsv(j.notes),
    ].join(",")
  );
  downloadFile(
    [headers.join(","), ...rows].join("\n"),
    `jobstrack-export-${new Date().toISOString().slice(0, 10)}.csv`,
    "text/csv;charset=utf-8;"
  );
  showToast("CSV exported.");
});

importJsonInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error("Invalid JSON format. Expected an array.");

    let imported = 0;
    for (const item of parsed) {
      if (item?.role && item?.company && item?.url) {
        await addJob({
          role: item.role,
          company: item.company,
          url: item.url,
          status: item.status,
          appliedAt: item.appliedAt,
          notes: item.notes,
        });
        imported += 1;
      }
    }
    showToast(`Imported ${imported} application(s).`);
  } catch (error) {
    showToast(error?.message || "Failed to import JSON file.");
  } finally {
    importJsonInput.value = "";
  }
});

searchInput.addEventListener("input", renderTable);
statusFilter.addEventListener("change", renderTable);

// Real-time sync across popup and dashboard tabs
subscribeToJobChanges(() => {
  refreshJobs();
});

populateStatusFilter();
refreshJobs();