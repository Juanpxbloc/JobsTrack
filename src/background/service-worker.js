chrome.runtime.onInstalled.addListener(() => {
  console.log("JobsTrack extension installed.");
});

// Message hub ready for future Phase 2 features (contextMenus, alarms, notifications)
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "PING") {
    sendResponse({ ok: true, version: chrome.runtime.getManifest().version });
  }
  return false;
});