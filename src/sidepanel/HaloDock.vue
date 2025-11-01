<script setup>
import { ref, computed, unref } from "vue";
import Header from "./components/header/Header.vue";
import MainPage from "./components/main/MainPage.vue";
import OnBoarding from "./components/onboarding/OnBoarding.vue";
import LlmStreamingBoxes from "./components/main/LlmStreamingBoxes.vue";
import { useHaloDockView } from "./view-logic/HaloDockView.js";

const props = defineProps({
  halo: {
    type: Object,
    required: true,
  },
});

const {
  currentUrl,
  currentFaviconUrl,
  language,
  nanoStatus,
  cloudStatus,
  chat,
  onboarding,
  vision,
  haloVisible,
  toggleHaloVisibility,
  showBackButton,
  showMainPage,
  handleBack,
} = useHaloDockView(props.halo);

const mainPageRef = ref(null);
const showLlmBoxesView = ref(false);

const getExposedValue = (key, fallback) =>
  computed(() => {
    const exposed = mainPageRef.value?.[key];
    if (exposed === undefined || exposed === null) {
      return typeof fallback === "function" ? fallback() : fallback;
    }
    return unref(exposed);
  });

const llmNanoContent = getExposedValue("nanoContent", "");
const llmNanoStatus = getExposedValue("nanoStatus", "idle");
const llmCloudContent = getExposedValue("cloudContent", "");
const llmCloudStatus = getExposedValue("cloudStatus", "idle");
const llmWebSearchResults = getExposedValue("webSearchResults", () => []);
const llmSuggestions = getExposedValue("streamingSuggestions", () => []);
const llmSuggestionsLoading = getExposedValue("suggestionsStreaming", false);
const llmAgentActivity = getExposedValue("agentActivity", () => ({
  stepIndex: null,
  stepText: "",
  domAnalysisStatus: "idle",
  elementLocatorStatus: "idle",
  domAnalysisResult: "",
  elementLocatorResult: "",
}));

const handleUpdateShowLlmBoxes = (value) => {
  showLlmBoxesView.value = value;
};

const handleBackClick = () => {
  if (showLlmBoxesView.value) {
    if (mainPageRef.value) {
      if (typeof mainPageRef.value.toggleLlmBoxes === "function") {
        mainPageRef.value.toggleLlmBoxes(false);
      } else {
        mainPageRef.value.showLlmBoxes = false;
      }
    }
    showLlmBoxesView.value = false;
  } else {
    handleBack();
  }
};

const handleViewAnalysisClick = () => {
  if (mainPageRef.value && typeof mainPageRef.value.toggleLlmBoxes === "function") {
    mainPageRef.value.toggleLlmBoxes(true);
  } else if (mainPageRef.value) {
    mainPageRef.value.showLlmBoxes = true;
  }
  showLlmBoxesView.value = true;
};
</script>

<template>
  <div class="halo-dock">
    <div class="halo-dock-content">
      <Header
        :url="currentUrl"
        :favicon="currentFaviconUrl"
        :language="language"
        :nano-status="nanoStatus"
        :cloud-status="cloudStatus"
        :show-back-button="showBackButton || showLlmBoxesView"
        :halo-visible="haloVisible"
        @back="handleBackClick"
        @toggle-halo="toggleHaloVisibility"
      ></Header>

      <OnBoarding v-if="!showMainPage && !showLlmBoxesView" :onboarding="onboarding" />

      <MainPage
        v-if="showMainPage"
        ref="mainPageRef"
        :chat="chat"
        :vision="vision"
        :current-url="currentUrl"
        :language="language"
        @update:show-llm-boxes="handleUpdateShowLlmBoxes"
        v-show="!showLlmBoxesView"
      />

      <LlmStreamingBoxes
        v-if="showLlmBoxesView"
        :nano-content="llmNanoContent"
        :nano-status="llmNanoStatus"
        :cloud-content="llmCloudContent"
        :cloud-status="llmCloudStatus"
        :web-search-results="llmWebSearchResults"
        :suggestions="llmSuggestions"
        :suggestions-loading="llmSuggestionsLoading"
        :agent-activity="llmAgentActivity"
      />
    </div>
    <button
      v-if="showMainPage && (nanoStatus !== 'idle' || cloudStatus !== 'idle') && !showLlmBoxesView"
      class="toggle-llm-link"
      @click="handleViewAnalysisClick"
    >
      View analysis results
    </button>
  </div>
</template>

<style scoped>
.halo-dock {
  padding: var(--spacing-lg) var(--spacing-xs);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: stretch;
  box-sizing: border-box;
  height: 100%;
}

.halo-dock-content {
  display: flex;
  flex-direction: column;
  gap: 18px;
  flex: 1;
  min-height: 0;
}

.toggle-llm-link {
  background: none;
  border: none;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  cursor: pointer;
  padding: 0;
  margin-bottom: 24px;
  align-self: flex-start;
  text-decoration: underline;
  opacity: 0.6;
  transition: opacity 0.2s ease;
  align-self: center;
}

.toggle-llm-link:hover {
  opacity: 1;
}
</style>
