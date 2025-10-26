// ICONS
const ICON = {
  16: "public/icons/icon16.png",
  48: "public/icons/icon48.png",
  128: "public/icons/icon128.png",
};

const ACTIVE_ICON = {
  16: "public/icons/active_icon16.png",
  48: "public/icons/active_icon48.png",
  128: "public/icons/active_icon128.png",
};

// STATE
const tabState = new Map();

// HELPERS
async function setIcon(tabId, active = false) {
  await chrome.action.setIcon({
    tabId,
    path: active ? ACTIVE_ICON : ICON,
  });
}

async function activate(tab) {
  if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://")) {
    console.warn(`[Follow Halo] Cannot inject on restricted page: ${tab.url}`);
    return;
  }

  try {
    chrome.sidePanel.open({ tabId: tab.id });

    const [{ result: isInjected }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => !!window.__FOLLOW_HALO_ACTIVE__,
    });

    if (isInjected) {
      await chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_OVERLAY" });
      await setIcon(tab.id, true);
      tabState.set(tab.id, true);
      return;
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["dist/content.js"],
    });
    await setIcon(tab.id, true);
    tabState.set(tab.id, true);
  } catch (err) {
    console.error("[Follow Halo] Failed to inject content script:", err);
  }
}

async function deactivate(tab) {
  try {
    chrome.sidePanel.close({ tabId: tab.id });

    await chrome.tabs.sendMessage(tab.id, { type: "CLOSE_OVERLAY" });
  } catch {
    console.warn(`[Follow Halo] No overlay found on tab ${tab.id}`);
  }
  await setIcon(tab.id, false);
  tabState.set(tab.id, false);
}

async function toggle(tab) {
  if (!tab?.id) return;
  const isActive = tabState.get(tab.id);
  return isActive ? deactivate(tab) : activate(tab);
}

chrome.tabs.onUpdated.addListener(async (tabId, tab) => {
  await chrome.sidePanel.setOptions({
    tabId,
    path: "sidepanel.html",
    enabled: true,
  });
});

chrome.action.onClicked.addListener(toggle);

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === "toggle-overlay" && tab?.id) {
    await toggle(tab);
  }
});

async function resetAllIcons() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.url?.startsWith("chrome://")) continue;
    tabState.set(tab.id, false);
    await setIcon(tab.id, false);
  }
}

chrome.runtime.onStartup.addListener(resetAllIcons);
chrome.runtime.onInstalled.addListener(resetAllIcons);

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId);
  if (!tab.url || tab.url.startsWith("chrome://")) return;
  const isActive = tabState.get(tab.id) || false;
  await setIcon(tab.id, isActive);
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === "halo-sidepanel") {
    port.onDisconnect.addListener(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await deactivate(tab);
      }
    });
  }
});
