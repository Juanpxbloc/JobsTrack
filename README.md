# JobsTrack

A **100% local browser extension (Manifest V3)** to capture, centralize, and track job applications directly inside the browser—no user accounts, authentication, or external cloud services required.

---

## Objective

Automate the collection and management of job postings through a lightweight extension loaded in **Developer mode** (Chrome, Edge, or Brave). All data stays locally on the user's machine inside `chrome.storage.local`, eliminating manual spreadsheets and external dependencies.

## Key Features

* **Quick Capture:** One-click extraction of job title, company, date, and URL from job boards, with inline editing inside the popup before saving.
* **Centralized Dashboard:** Internal view (`dashboard.html`) synced in real time with the popup via `chrome.storage.onChanged`.
* **Data Sovereignty & Portability:** Fully local persistence with manual **JSON** and **CSV** export/import for backups or migrating between machines.
* **Unified Statuses:** Standardized status catalog with change history (`statusHistory`):
  * `Applied`
  * `In Progress`
  * `Technical Test`
  * `Interview`
  * `Offer`
  * `Rejected`
  * `Discarded`

## Architecture

The extension follows a self-contained **Manifest V3** architecture built with vanilla JavaScript:

| Component | File / Technology | Primary Role |
| :--- | :--- | :--- |
| **Manifest & Core** | `manifest.json` (Manifest V3) | Minimal permissions, popup configuration, and internal views. |
| **Content Script** | Vanilla JavaScript | Reads the DOM on job boards to extract listing details. |
| **Popup** | `popup.html`, `popup.js`, CSS | Compact interface to review, edit, and save the application. |
| **Service Worker** | Background script | Coordinates context menus and serializes storage writes. |
| **Dashboard** | `dashboard.html` | Reactive overview board for browsing, filtering, and updating statuses. |
| **Storage** | `chrome.storage.local` | Per-application keys (`job_<id>`) plus a lightweight index (`job_index`). |
| **Backups** | Local JSON / CSV | Manual export and import across devices. |

> **Consistency note:** Each application is stored under its own key (or routed through serialized writes in the Service Worker) to prevent race conditions and keep the status history updated live.

## Local Installation & Quick Test (Developer Mode)

1. Open `chrome://extensions` in your browser (or `edge://extensions` / `brave://extensions` on Edge or Brave).
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the `JobsTrack` folder (the directory containing `manifest.json`).
4. Open any job listing on LinkedIn (or any other website), click the **JobsTrack** extension icon, save the application, and click **Open Dashboard →**.
5. Try updating the application status from the dashboard and saving another job posting from the popup while the dashboard is open to confirm real-time syncing.

## Privacy & Sharing

* **No cloud storage:** Your job application data lives strictly inside your browser's local storage.
* **Do not commit personal data:** If you share the code or fork the repo, exclude any exported CSV/JSON files containing real applications. Use an empty JSON file or dummy data for testing and demos.
