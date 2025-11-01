<script setup>
import { ref, watch, onMounted } from "vue";
import { Brain, Cloud, Sparkles } from "lucide-vue-next";

const props = defineProps({
  nanoContent: {
    type: String,
    default: "",
  },
  nanoStatus: {
    type: String,
    default: "idle", // idle, processing, completed, error
  },
  cloudContent: {
    type: String,
    default: "",
  },
  cloudStatus: {
    type: String,
    default: "idle",
  },
  webSearchResults: {
    type: Array,
    default: () => [],
  },
  suggestions: {
    type: Array,
    default: () => [],
  },
  suggestionsLoading: {
    type: Boolean,
    default: false,
  },
  agentActivity: {
    type: Object,
    default: () => ({
      stepIndex: null,
      stepText: "",
      domAnalysisStatus: "idle",
      elementLocatorStatus: "idle",
      domAnalysisResult: "",
      elementLocatorResult: "",
    }),
  },
});

const activeTab = ref("nano");

onMounted(() => {
  // Set cloud as default if it's not idle
  if (props.cloudStatus !== "idle") {
    activeTab.value = "cloud";
  }
});

// Auto-switch to the tab that just started processing
watch(
  () => props.nanoStatus,
  (newStatus, oldStatus) => {
    if (oldStatus !== "processing" && newStatus === "processing") {
      activeTab.value = "nano";
    }
  }
);

watch(
  () => props.cloudStatus,
  (newStatus, oldStatus) => {
    if (oldStatus !== "processing" && newStatus === "processing") {
      activeTab.value = "cloud";
    }
  }
);
</script>

<template>
  <div class="llm-boxes-container">
    <div class="tabs-header">
      <button
        class="tab-button"
        :class="{
          active: activeTab === 'nano',
          'has-activity': nanoStatus === 'processing' || suggestionsLoading,
        }"
        @click="activeTab = 'nano'"
      >
        <Brain :size="16" class="tab-icon" />
        <span>Nano</span>
        <span v-if="nanoStatus === 'processing' || suggestionsLoading" class="activity-indicator"></span>
      </button>

      <button
        class="tab-button"
        :class="{ active: activeTab === 'cloud', 'has-activity': cloudStatus === 'processing' }"
        @click="activeTab = 'cloud'"
      >
        <Cloud :size="16" class="tab-icon" />
        <span>Cloud</span>
        <span v-if="cloudStatus === 'processing'" class="activity-indicator"></span>
      </button>
    </div>

    <div v-show="activeTab === 'nano'" class="llm-box nano-box" :class="`status-${nanoStatus}`">
      <div class="llm-box-header">
        <div class="header-left">
          <Brain :size="16" class="llm-icon" />
          <span class="llm-name">Nano</span>
        </div>
        <span class="pill" :class="suggestionsLoading ? 'processing' : nanoStatus">
          {{ suggestionsLoading ? "Suggesting..." : nanoStatus === "processing" ? "Analyzing..." : nanoStatus }}
        </span>
      </div>

      <div class="llm-box-content">
        <div v-if="nanoStatus === 'idle'" class="placeholder-text">Waiting to analyze page...</div>
        <div v-else-if="nanoStatus === 'processing'" class="processing-indicator">
          <div v-if="!nanoContent" class="thinking-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div v-else class="content-text streaming">
            {{ nanoContent }}
          </div>
        </div>
        <div v-else class="content-text">
          {{ nanoContent }}
        </div>

        <div v-if="suggestionsLoading || suggestions.length" class="llm-suggestions">
          <div class="suggestions-header">
            <Sparkles :size="14" class="suggestions-icon" />
            <span>Task Suggestions</span>
          </div>

          <div v-if="suggestionsLoading && suggestions.length === 0" class="suggestions-loading">
            <div class="thinking-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <span class="loading-text">Generating suggestions...</span>
          </div>

          <ul v-else-if="suggestions.length" class="suggestions-list">
            <li v-for="(suggestion, index) in suggestions" :key="index" class="suggestion-item">
              {{ suggestion }}
              <span v-if="suggestionsLoading && index === suggestions.length - 1" class="streaming-caret"></span>
            </li>
          </ul>
        </div>

        <!-- Agent Activity Section -->
        <div v-if="agentActivity.stepIndex !== null" class="agent-activity-section">
          <div class="agent-activity-header">
            <Sparkles :size="14" class="suggestions-icon" />
            <span>Step {{ agentActivity.stepIndex + 1 }} Analysis</span>
          </div>
          <div class="agent-step-text">{{ agentActivity.stepText }}</div>

          <!-- Element Locator Agent -->
          <div class="agent-row">
            <div class="agent-name">
              <span class="agent-icon">🎯</span>
              Element Locator
            </div>
            <div class="agent-status-container">
              <span class="pill" :class="agentActivity.elementLocatorStatus">
                {{
                  agentActivity.elementLocatorStatus === "processing"
                    ? "Locating..."
                    : agentActivity.elementLocatorStatus
                }}
              </span>
            </div>
          </div>
          <div
            v-if="agentActivity.elementLocatorResult && agentActivity.elementLocatorStatus !== 'idle'"
            class="agent-result"
          >
            {{ agentActivity.elementLocatorResult }}
          </div>

          <div class="agent-row">
            <div class="agent-name">
              <span class="agent-icon">🔍</span>
              DOM Analyzer
            </div>
            <div class="agent-status-container">
              <span class="pill" :class="agentActivity.domAnalysisStatus">
                {{
                  agentActivity.domAnalysisStatus === "processing" ? "Analyzing..." : agentActivity.domAnalysisStatus
                }}
              </span>
            </div>
          </div>
          <div
            v-if="agentActivity.domAnalysisResult && agentActivity.domAnalysisStatus !== 'idle'"
            class="agent-result"
          >
            {{ agentActivity.domAnalysisResult }}
          </div>
        </div>
      </div>
    </div>

    <div v-show="activeTab === 'cloud'" class="llm-box cloud-box" :class="`status-${cloudStatus}`">
      <div class="llm-box-header">
        <div class="header-left">
          <Cloud :size="16" class="llm-icon" />
          <span class="llm-name">Cloud</span>
        </div>
        <span class="pill" :class="cloudStatus">
          {{ cloudStatus === "processing" ? "Searching..." : cloudStatus }}
        </span>
      </div>

      <div class="llm-box-content">
        <div v-if="cloudStatus === 'idle'" class="placeholder-text">Waiting for web search...</div>
        <div v-else-if="cloudStatus === 'processing'" class="processing-indicator">
          <div v-if="!cloudContent && webSearchResults.length === 0" class="thinking-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>

          <div v-if="webSearchResults.length > 0" class="web-search-results">
            <div class="search-header">Web Search Results</div>
            <div v-for="(result, index) in webSearchResults" :key="index" class="search-result">
              <div class="result-title">{{ result.title }}</div>
              <div class="result-url">{{ result.url }}</div>
            </div>
          </div>

          <div v-if="cloudContent" class="content-text streaming">
            {{ cloudContent }}
          </div>
        </div>
        <div v-else class="content-text">
          {{ cloudContent }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.llm-boxes-container {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

/* Tabs Header */
.tabs-header {
  display: flex;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs);
  background: var(--color-background-light);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
}

.tab-button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.tab-button:hover {
  background: var(--color-background);
  color: var(--color-text-primary);
}

.tab-button.active {
  background: var(--color-background);
  color: var(--color-primary);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.tab-icon {
  transition: transform 0.2s ease;
}

.tab-button.active .tab-icon {
  transform: scale(1.1);
}

.activity-indicator {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-warning);
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(0.8);
  }
}

.llm-box {
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--color-background);
  transition: var(--transition-base);
  display: flex;
  flex-direction: column;
  max-height: 440px;
}

.llm-box.status-processing {
  border-color: var(--color-warning);
  box-shadow: 0 0 0 3px var(--color-warning-light);
}

.llm-box.status-completed {
  border-color: var(--color-primary);
}

.llm-box.status-error {
  border-color: var(--color-error);
  box-shadow: 0 0 0 3px var(--color-error-light);
}

.llm-box-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md) var(--spacing-lg);
  background: var(--color-background-light);
  border-bottom: 1px solid var(--color-border);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.llm-icon {
  color: var(--color-primary);
}

.llm-name {
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text-primary);
}

.llm-box-content {
  padding: var(--spacing-lg);
  min-height: 120px;
  overflow-y: auto;
  flex: 1;
}

.placeholder-text {
  color: var(--color-muted);
  font-size: var(--font-size-sm);
  font-style: italic;
}

.content-text {
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  line-height: 1.6;
  white-space: pre-wrap;
}

.content-text.streaming::after {
  content: "▋";
  animation: blink 1s infinite;
  margin-left: 2px;
}

@keyframes blink {
  0%,
  50% {
    opacity: 1;
  }
  51%,
  100% {
    opacity: 0;
  }
}

.processing-indicator {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.thinking-dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-lg) 0;
}

.thinking-dots span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-warning);
  animation: bounce 1.4s infinite ease-in-out both;
}

.thinking-dots span:nth-child(1) {
  animation-delay: -0.32s;
}

.thinking-dots span:nth-child(2) {
  animation-delay: -0.16s;
}

@keyframes bounce {
  0%,
  80%,
  100% {
    transform: scale(0);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

.llm-suggestions {
  margin-top: var(--spacing-lg);
  padding-top: var(--spacing-md);
  border-top: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.suggestions-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-muted);
}

.suggestions-icon {
  color: var(--color-muted);
}

.suggestions-loading {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.loading-text {
  font-style: italic;
}

.suggestions-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.suggestion-item {
  background: var(--color-background-light);
  border-radius: var(--radius-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  line-height: 1.4;
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.streaming-caret {
  width: 6px;
  height: 14px;
  background: var(--color-primary);
  display: inline-block;
  animation: caretBlink 1s steps(1, end) infinite;
}

@keyframes caretBlink {
  0%,
  50% {
    opacity: 1;
  }
  50.1%,
  100% {
    opacity: 0;
  }
}

.web-search-results {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.search-header {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-muted);
}

.search-result {
  padding: var(--spacing-md);
  background: var(--color-background-light);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
}

.result-title {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: var(--spacing-xs);
}

.result-url {
  font-size: var(--font-size-xs);
  color: var(--color-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.agent-activity-section {
  margin-top: var(--spacing-lg);
  padding-top: var(--spacing-md);
  border-top: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.agent-activity-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-muted);
}

.agent-step-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  font-weight: 500;
  padding: var(--spacing-sm);
  background: var(--color-background-light);
  border-radius: var(--radius-sm);
  border-left: 3px solid var(--color-primary);
}

.agent-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-background-light);
  border-radius: var(--radius-sm);
}

.agent-name {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-primary);
}

.agent-icon {
  font-size: 16px;
  line-height: 1;
}

.agent-status-container {
  display: flex;
  align-items: center;
}

.agent-result {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  padding: var(--spacing-xs) var(--spacing-md);
  margin-left: var(--spacing-xl);
  background: rgba(129, 140, 248, 0.05);
  border-radius: var(--radius-sm);
  border-left: 2px solid var(--color-primary);
}
</style>
