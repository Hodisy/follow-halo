import logger from "../utils/logger.js";

export async function sendContentMessage(message) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      logger.debug("No active tab found");
      return null;
    }

    const response = await chrome.tabs.sendMessage(tab.id, message);
    return response ?? null;
  } catch (error) {
    logger.debug("Failed to reach content script", error);
    return null;
  }
}
