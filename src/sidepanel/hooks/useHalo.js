import { ref, onMounted } from "vue";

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
      }
    } catch (error) {
      console.error("Error fetching current tab URL:", error);
      currentUrl.value = null;
    }
  };

  onMounted(() => {
    fetchCurrentTabUrl();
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
