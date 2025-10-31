<script setup>
import { Sparkles } from "lucide-vue-next";
import { useSuggestionsView } from "../../view-logic/SuggestionsView.js";

const props = defineProps({
  chat: {
    type: Object,
    required: false,
  },
  currentUrl: {
    type: String,
    default: "",
  },
  hasSteps: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["select", "regenerate", "stream-update"]);

const {
  isLoading,
  displayedSuggestions,
  isRegenerating,
  removedSuggestions,
  showRegenerateButton,
  selectSuggestion,
  regenerate,
} = useSuggestionsView(props, emit);
</script>

<template>
  <div class="suggestions-panel">
    <div class="suggestions-header">
      <Sparkles :size="14" class="header-icon" />
      <span>Suggestions</span>
    </div>

    <p class="suggestions-description">Quick ideas to help you get started with common tasks</p>

    <div v-if="isLoading" class="suggestions-loading">
      <div v-for="i in 3" :key="i" class="suggestion-skeleton"></div>
    </div>

    <div v-else class="suggestions-content">
      <div class="suggestions-list">
        <button
          v-for="(suggestion, i) in displayedSuggestions"
          :key="suggestion"
          class="suggestion-item"
          :class="{ 'fade-out': removedSuggestions.has(suggestion) }"
          :style="{ animationDelay: `${i * 0.1}s` }"
          @click="selectSuggestion(suggestion)"
          :disabled="isRegenerating || removedSuggestions.has(suggestion)"
        >
          {{ suggestion }}
        </button>
      </div>

      <button
        v-if="showRegenerateButton"
        class="regenerate-btn fade-in-btn"
        @click="regenerate"
        :disabled="isRegenerating"
      >
        {{ isRegenerating ? "Thinking..." : "Suggest different tasks" }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.suggestions-panel {
  margin: var(--spacing-md) 0 var(--spacing-xl);
}

.suggestions-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-muted);
  margin-bottom: var(--spacing-sm);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.header-icon {
  color: var(--color-muted);
}

.suggestions-description {
  font-size: var(--font-size-sm);
  color: var(--color-muted);
  margin: 0 0 var(--spacing-lg) 0;
  line-height: 1.5;
  font-weight: 400;
}

.suggestions-loading {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.suggestion-skeleton {
  height: 34px;
  background: linear-gradient(
    90deg,
    var(--color-background-light) 0%,
    rgba(226, 232, 240, 0.6) 50%,
    var(--color-background-light) 100%
  );
  background-size: 200% 100%;
  border-radius: var(--radius-sm);
  position: relative;
  overflow: hidden;
  animation: shimmer 2s ease-in-out infinite;
  opacity: 0.7;
}

@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.suggestions-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.suggestions-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.suggestion-item {
  background: transparent;
  border: none;
  padding: var(--spacing-md) 10px;
  text-align: left;
  cursor: pointer;
  transition: var(--transition-base);
  font-size: var(--font-size-md);
  color: var(--color-text-secondary);
  font-weight: 500;
  border-radius: var(--radius-sm);
  line-height: 1.4;
  opacity: 0;
  animation: fadeInUp 0.3s ease forwards;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.suggestion-item:hover:not(:disabled) {
  background: var(--color-background-light);
  color: var(--color-text-primary);
}

.suggestion-item:active:not(:disabled) {
  background: #f1f5f9;
}

.suggestion-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.suggestion-item.fade-out {
  animation: fadeOut 0.3s ease forwards;
}

@keyframes fadeOut {
  from {
    opacity: 1;
    transform: translateX(0);
  }
  to {
    opacity: 0;
    transform: translateX(-10px);
  }
}

.regenerate-btn {
  background: transparent;
  border: 1px dashed var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 500;
  cursor: pointer;
  padding: var(--spacing-md) 10px;
  text-align: center;
  transition: var(--transition-base);
  border-radius: var(--radius-sm);
  width: 100%;
  margin-top: var(--spacing-xs);
}

.regenerate-btn:hover:not(:disabled) {
  color: var(--color-primary);
  border-color: var(--color-primary);
  background: var(--color-primary-light);
}

.regenerate-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.fade-in-btn {
  opacity: 0;
  animation: fadeIn 0.3s ease 0.3s forwards;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
