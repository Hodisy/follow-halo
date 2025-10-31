import { onMounted, onUnmounted, ref } from "vue";
import STORAGE from "../config/storageKeys.js";
import storageService from "../services/StorageService.js";
import logger from "../utils/logger.js";
import ChatWrapper from "../services/chat/ChatWrapper.js";
import geminiService from "../services/GeminiService.js";
import nanoService from "../services/NanoService.js";
import chatRepository from "../repositories/ChatRepository.js";
import { useOnboarding } from "./modules/useOnboarding.js";
import { useVision } from "./modules/useVision.js";
import { sendContentMessage } from "../utils/contentMessaging.js";

export function useHalo() {
  const currentUrl = ref(null);
  const currentFaviconUrl = ref(null);
  const language = ref(chrome.i18n.getUILanguage());
  const nanoStatus = ref("disabled");
  const cloudStatus = ref("disabled");
  const haloVisible = ref(false);

  const chat = new ChatWrapper({
    geminiService,
    nanoService,
    chatRepository,
    nanoStatus,
    cloudStatus,
  });

  const onboarding = useOnboarding();
  const vision = useVision(chat);

  const handleRuntimeMessage = (message) => {
    if (!message || message.type !== "HALO_VISIBILITY_CHANGED") {
      return;
    }
    if (typeof message.visible === "boolean") {
      haloVisible.value = message.visible;
      logger.debug("Halo visibility updated from content", message.visible);
    }
  };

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
      const faviconUrl = `${url.origin}/favicon.ico`;
      const response = await fetch(faviconUrl, { method: "HEAD" });
      if (response.ok) {
        currentFaviconUrl.value = faviconUrl;
      } else {
        currentFaviconUrl.value = null;
      }
    } catch (err) {
      console.warn("Error fetching favicon:", err);
      currentFaviconUrl.value = null;
    }
  };

  const setHaloVisibility = async (visible) => {
    try {
      const response = await sendContentMessage({
        type: "HALO_SET_VISIBILITY",
        visible: Boolean(visible),
      });

      if (response && typeof response.visible === "boolean") {
        haloVisible.value = response.visible;
        return response.visible;
      }

      haloVisible.value = Boolean(visible);
      return haloVisible.value;
    } catch (error) {
      logger.error("Error setting halo visibility:", error);
      haloVisible.value = Boolean(visible);
      return haloVisible.value;
    }
  };

  const toggleHaloVisibility = async () => {
    try {
      const response = await sendContentMessage({ type: "HALO_TOGGLE_VISIBILITY" });
      if (response && typeof response.visible === "boolean") {
        haloVisible.value = response.visible;
        return response.visible;
      }

      haloVisible.value = !haloVisible.value;
      return haloVisible.value;
    } catch (error) {
      logger.error("Error toggling halo visibility:", error);
      haloVisible.value = !haloVisible.value;
      return haloVisible.value;
    }
  };

  const refreshHaloVisibility = async () => {
    try {
      const response = await sendContentMessage({ type: "HALO_GET_VISIBILITY" });
      if (response && typeof response.visible === "boolean") {
        haloVisible.value = response.visible;
      }
      return haloVisible.value;
    } catch (error) {
      logger.error("Error refreshing halo visibility:", error);
      return haloVisible.value;
    }
  };

  const loadStatus = async () => {
    try {
      const [nanoEnabled, cloudEnabled, cloudApiKey] = await Promise.all([
        storageService.get(STORAGE.nanoEnabled),
        storageService.get(STORAGE.cloudEnabled),
        storageService.get(STORAGE.cloudApiKey),
      ]);

      nanoStatus.value = nanoEnabled === true ? "active" : "disabled";
      cloudStatus.value = cloudEnabled === true ? "active" : "disabled";

      let apiKeyToUse = null;
      let apiKeySource = null;

      if (cloudApiKey && typeof cloudApiKey === "string" && cloudApiKey.trim()) {
        apiKeyToUse = cloudApiKey;
        apiKeySource = "storage";
      } else {
        const envApiKey = import.meta.env.VITE_CLOUD_API_KEY;
        if (envApiKey && typeof envApiKey === "string" && envApiKey.trim()) {
          apiKeyToUse = envApiKey;
          apiKeySource = "environment";
        }
      }

      if (apiKeyToUse) {
        geminiService.setApiKey(apiKeyToUse);
        logger.debug(`Gemini API key loaded and set from ${apiKeySource}`);
      }

      logger.debug("Status loaded from storage:", {
        nanoStatus: nanoStatus.value,
        cloudStatus: cloudStatus.value,
        hasCloudApiKey: Boolean(apiKeyToUse),
        apiKeySource,
      });
    } catch (error) {
      logger.error("Error loading status from storage:", error);
    }
  };

  let unsubscribe = null;

  onMounted(async () => {
    if (chrome?.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener(handleRuntimeMessage);
    }

    await storageService.clear();

    await fetchCurrentTabUrl();
    await fetchCurrentFaviconUrl();
    await refreshHaloVisibility();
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
        if (changes[STORAGE.cloudApiKey]) {
          const newApiKey = changes[STORAGE.cloudApiKey].newValue;
          if (newApiKey && typeof newApiKey === "string" && newApiKey.trim()) {
            geminiService.setApiKey(newApiKey);
            logger.debug("Gemini API key updated from storage change");
          } else {
            const envApiKey = import.meta.env.VITE_CLOUD_API_KEY;
            if (envApiKey && typeof envApiKey === "string" && envApiKey.trim()) {
              geminiService.setApiKey(envApiKey);
              logger.debug("Gemini API key cleared from storage, using environment variable");
            } else {
              geminiService.setApiKey(null);
              logger.debug("Gemini API key cleared");
            }
          }
        }
      },
      [STORAGE.nanoEnabled, STORAGE.cloudEnabled, STORAGE.cloudApiKey]
    );
  });

  onUnmounted(() => {
    if (unsubscribe) {
      unsubscribe();
    }
    if (chrome?.runtime?.onMessage) {
      chrome.runtime.onMessage.removeListener(handleRuntimeMessage);
    }
  });

  return {
    /* Page context */
    chat,
    currentUrl,
    currentFaviconUrl,
    language,
    /* Status */
    nanoStatus,
    cloudStatus,
    /* Halo visibility */
    haloVisible,
    setHaloVisibility,
    toggleHaloVisibility,
    refreshHaloVisibility,
    /* Actions */
    fetchCurrentTabUrl,
    /* Module hooks */
    onboarding,
    vision,
  };
}
