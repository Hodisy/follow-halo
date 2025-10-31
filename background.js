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
const tabState = new Map(); // { tabId: { active: boolean, bubblePosition: { left, top } } }

// HELPERS
async function setIcon(tabId, active = false) {
  await chrome.action.setIcon({
    tabId,
    path: active ? ACTIVE_ICON : ICON,
  });
}

// Messages: TOGGLE_OVERLAY, CLOSE_OVERLAY, SAVE_BUBBLE_POSITION, GET_BUBBLE_POSITION
async function activate(tab) {
  if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://")) {
    console.warn(`Cannot inject on restricted page: ${tab.url}`);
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

      const state = tabState.get(tab.id) || { active: false };
      state.active = true;
      tabState.set(tab.id, state);
      return;
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["dist/content.js"],
    });
    await setIcon(tab.id, true);

    const state = tabState.get(tab.id) || {};
    state.active = true;
    tabState.set(tab.id, state);
  } catch (err) {
    console.error("Failed to inject content script:", err);
  }
}

async function deactivate(tab) {
  try {
    chrome.sidePanel.close({ tabId: tab.id });

    await chrome.tabs.sendMessage(tab.id, { type: "CLOSE_OVERLAY" });
  } catch {
    console.warn(`No overlay found on tab ${tab.id}`);
  }
  await setIcon(tab.id, false);

  tabState.delete(tab.id);
}

async function toggle(tab) {
  if (!tab?.id) return;
  const state = tabState.get(tab.id);
  const isActive = state?.active || false;
  return isActive ? deactivate(tab) : activate(tab);
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  await chrome.sidePanel.setOptions({
    tabId,
    path: "sidepanel.html",
    enabled: true,
  });

  const state = tabState.get(tabId);
  if (changeInfo.status === "complete" && state?.active) {
    if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://")) {
      await deactivate(tab);
      return;
    }

    try {
      const [{ result: isInjected }] = await chrome.scripting.executeScript({
        target: { tabId },
        func: () => !!window.__FOLLOW_HALO_ACTIVE__,
      });

      if (!isInjected) {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ["dist/content.js"],
        });
      }
    } catch (err) {
      console.error("Failed to reinject content script:", err);
      await deactivate(tab);
    }
  }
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
    tabState.delete(tab.id);
    await setIcon(tab.id, false);
  }
}

chrome.runtime.onStartup.addListener(resetAllIcons);
chrome.runtime.onInstalled.addListener(resetAllIcons);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "SAVE_BUBBLE_POSITION" && sender.tab?.id) {
    const state = tabState.get(sender.tab.id) || { active: true };
    state.bubblePosition = message.position;
    tabState.set(sender.tab.id, state);
    console.debug(`Saved bubble position for tab ${sender.tab.id}:`, message.position);
  } else if (message.type === "GET_BUBBLE_POSITION" && sender.tab?.id) {
    const state = tabState.get(sender.tab.id);
    const position = state?.bubblePosition || null;
    console.debug(`Retrieved bubble position for tab ${sender.tab.id}:`, position);
    sendResponse(position);
    return true;
  } else if (message.type === "CAPTURE_PAGE_SCREENSHOT" && sender.tab?.windowId !== undefined) {
    chrome.tabs.captureVisibleTab(
      sender.tab.windowId,
      {
        format: message.format === "jpeg" ? "jpeg" : "png",
        quality: typeof message.quality === "number" ? Math.round(message.quality * 100) : undefined,
      },
      (dataUrl) => {
        if (chrome.runtime.lastError) {
          console.error("Failed to capture screenshot:", chrome.runtime.lastError);
          sendResponse({ error: chrome.runtime.lastError.message || "capture_failed" });
          return;
        }

        sendResponse({ dataUrl });
      }
    );
    return true;
  }
});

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
