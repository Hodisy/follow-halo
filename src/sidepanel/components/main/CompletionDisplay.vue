<script setup>
import { useCompletionDisplayView } from "../../view-logic/CompletionDisplayView.js";

const props = defineProps({
  completion: {
    type: Object,
    default: null,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
});

const { currentPhrase, showConfetti } = useCompletionDisplayView(props);
</script>

<template>
  <div class="completion-display">
    <div v-if="isLoading" class="completion-loader">
      <div class="loader-spinner"></div>
      <div class="loader-phrase">{{ currentPhrase }}</div>
    </div>

    <div v-else-if="completion" class="completion-card">
      <div class="completion-header">
        <span class="confetti-emoji">✨</span>
        <span class="completion-title">{{ completion.message }}</span>
      </div>

      <ul v-if="completion.nextSteps && completion.nextSteps.length" class="completion-next-steps">
        <li v-for="(step, index) in completion.nextSteps" :key="index">
          {{ step }}
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.completion-display {
  width: 100%;
}

.completion-loader {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-lg);
  padding: var(--spacing-xl);
  background: linear-gradient(135deg, rgba(129, 140, 248, 0.08), rgba(79, 70, 229, 0.05));
  border-radius: var(--radius-md);
  border: 1px solid rgba(129, 140, 248, 0.15);
}

.loader-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(129, 140, 248, 0.2);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loader-phrase {
  font-size: var(--font-size-base);
  font-weight: 500;
  color: var(--color-primary);
  text-align: center;
  min-height: 24px;
  animation: fadeInOut 2s ease-in-out infinite;
}

@keyframes fadeInOut {
  0%,
  100% {
    opacity: 0;
    transform: translateY(4px);
  }
  50% {
    opacity: 1;
    transform: translateY(0);
  }
}

.completion-card {
  position: relative;
  padding: var(--spacing-lg);
  border-radius: var(--radius-md);
  border: 1px solid rgba(129, 140, 248, 0.25);
  background: linear-gradient(135deg, rgba(129, 140, 248, 0.12), rgba(79, 70, 229, 0.08));
  animation: slideInUp 0.5s ease;
  overflow: hidden;
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.completion-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  font-weight: 600;
  color: var(--color-primary);
  margin-bottom: var(--spacing-md);
}

.completion-title {
  font-size: var(--font-size-md);
}

.confetti-emoji {
  font-size: 1.4em;
  line-height: 1;
  animation: pulse 1s ease infinite;
}

@keyframes pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
}

.completion-next-steps {
  margin: 0;
  padding-left: 1em;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}
</style>
