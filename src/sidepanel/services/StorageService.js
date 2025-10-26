import logger from "../utils/logger.js";

class StorageService {
  async get(key) {
    try {
      const result = await chrome.storage.local.get([key]);
      return result[key] ?? null;
    } catch (error) {
      logger.error(`Failed to get key "${key}" from storage:`, error);
      return null;
    }
  }

  async getAll() {
    try {
      const result = await chrome.storage.local.get(null);
      return result;
    } catch (error) {
      logger.error(`Failed to get all from storage:`, error);
      return {};
    }
  }

  async set(key, value) {
    try {
      await chrome.storage.local.set({ [key]: value });
      logger.debug(`Storage set: ${key}`, value);
      return true;
    } catch (error) {
      logger.error(`Failed to set key "${key}" in storage:`, error);
      return false;
    }
  }

  async remove(key) {
    try {
      await chrome.storage.local.remove([key]);
      logger.debug(`Storage removed: ${key}`);
      return true;
    } catch (error) {
      logger.error(`Failed to remove key "${key}" from storage:`, error);
      return false;
    }
  }

  async clear() {
    try {
      await chrome.storage.local.clear();
      logger.warn(`Storage cleared`);
      return true;
    } catch (error) {
      logger.error(`Failed to clear storage:`, error);
      return false;
    }
  }

  onChange(callback, key = null) {
    const listener = (changes, areaName) => {
      if (areaName === "local") {
        if (!key) {
          callback(changes, areaName);
          return;
        }

        const keysToWatch = Array.isArray(key) ? key : [key];
        const filteredChanges = {};
        let hasRelevantChanges = false;

        for (const watchKey of keysToWatch) {
          if (changes[watchKey]) {
            filteredChanges[watchKey] = changes[watchKey];
            hasRelevantChanges = true;
          }
        }
        if (hasRelevantChanges) {
          callback(filteredChanges, areaName);
        }
      }
    };

    chrome.storage.onChanged.addListener(listener);

    return () => {
      chrome.storage.onChanged.removeListener(listener);
    };
  }
}

export default new StorageService();
