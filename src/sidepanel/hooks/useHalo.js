import { onMounted, onUnmounted, ref } from "vue";
import STORAGE from "../config/storageKeys.js";
import storageService from "../services/StorageService.js";
import logger from "../utils/logger.js";

export function useHalo() {
  const currentUrl = ref(null);
  const language = ref(chrome.i18n.getUILanguage());
  const nanoStatus = ref("disabled");
  const cloudStatus = ref("disabled");

  const fetchCurrentTabUrl = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url) {
        currentUrl.value = tab.url;
        logger.debug("Current tab URL:", tab.url);
      }
    } catch (error) {
      logger.error("Error fetching current tab URL:", error);
      currentUrl.value = null;
    }
  };

  const loadStatus = async () => {
    try {
      const nanoEnabled = await storageService.get(STORAGE.nanoEnabled);
      const cloudEnabled = await storageService.get(STORAGE.cloudEnabled);

      nanoStatus.value = nanoEnabled === true ? "enabled" : "disabled";
      cloudStatus.value = cloudEnabled === true ? "enabled" : "disabled";

      logger.debug("Status loaded from storage:", {
        nanoStatus: nanoStatus.value,
        cloudStatus: cloudStatus.value,
      });
    } catch (error) {
      logger.error("Error loading status from storage:", error);
    }
  };

  let unsubscribe = null;

  onMounted(async () => {
    await fetchCurrentTabUrl();
    await loadStatus();

    unsubscribe = storageService.onChange(
      (changes) => {
        if (changes[STORAGE.nanoEnabled]) {
          nanoStatus.value = changes[STORAGE.nanoEnabled].newValue === true ? "enabled" : "disabled";
          logger.debug("nanoStatus updated:", nanoStatus.value);
        }
        if (changes[STORAGE.cloudEnabled]) {
          cloudStatus.value = changes[STORAGE.cloudEnabled].newValue === true ? "enabled" : "disabled";
          logger.debug("cloudStatus updated:", cloudStatus.value);
        }
      },
      [STORAGE.nanoEnabled, STORAGE.cloudEnabled]
    );
  });

  onUnmounted(() => {
    if (unsubscribe) {
      unsubscribe();
    }
  });

  return {
    /* Page context */
    currentUrl,
    language,
    /* Status */
    nanoStatus,
    cloudStatus,
    /* Actions */
    fetchCurrentTabUrl,
  };
}
