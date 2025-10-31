import { onMounted, onUnmounted, ref } from "vue";
import STORAGE from "../config/storageKeys.js";
import storageService from "../services/StorageService.js";
import logger from "../utils/logger.js";
import { useOnboarding } from "./modules/useOnboarding.js";

export function useHalo() {
  const currentUrl = ref(null);
  const currentFaviconUrl = ref(null);
  const language = ref(chrome.i18n.getUILanguage());
  const nanoStatus = ref("disabled");
  const cloudStatus = ref("disabled");

  const onboarding = useOnboarding();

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

  const fetchCurrentFaviconUrl = async () => {
    if (!currentUrl.value) return null;
    try {
      const url = new URL(currentUrl.value);
      currentFaviconUrl.value = `${url.origin}/favicon.ico`;
    } catch {
      return null;
    }
  };

  const loadStatus = async () => {
    try {
      const nanoEnabled = await storageService.get(STORAGE.nanoEnabled);
      const cloudEnabled = await storageService.get(STORAGE.cloudEnabled);

      nanoStatus.value = nanoEnabled === true ? "active" : "disabled";
      cloudStatus.value = cloudEnabled === true ? "active" : "disabled";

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
    await fetchCurrentFaviconUrl();
    await loadStatus();

    unsubscribe = storageService.onChange(
      (changes) => {
        if (changes[STORAGE.nanoEnabled]) {
          nanoStatus.value = changes[STORAGE.nanoEnabled].newValue === true ? "active" : "disabled";
          logger.debug("nanoStatus updated:", nanoStatus.value);
        }
        if (changes[STORAGE.cloudEnabled]) {
          cloudStatus.value = changes[STORAGE.cloudEnabled].newValue === true ? "active" : "disabled";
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
    /* Module hooks */
    onboarding,
  };
}
