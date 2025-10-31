<script setup>
import { Target } from "lucide-vue-next";
import { useCurrentGoalView } from "../../view-logic/CurrentGoalView.js";

const props = defineProps({
  goal: {
    type: String,
    required: true,
  },
  isProcessing: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["cancel-goal"]);

const { displayGoal, statusText } = useCurrentGoalView(props);

const cancelGoal = () => {
  emit("cancel-goal");
};
</script>

<template>
  <div class="current-goal-panel">
    <div class="goal-header">
      <div class="header-left">
        <Target :size="16" class="header-icon" />
        <span>Current Objective</span>
      </div>
      <button class="cancel-button" @click="cancelGoal" title="Cancel current goal">
        Cancel
      </button>
    </div>

    <div class="goal-content">
      <p class="goal-text">{{ displayGoal }}</p>
      <div v-if="isProcessing" class="goal-status">
        <div class="status-indicator"></div>
        <span class="status-text">{{ statusText }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.current-goal-panel {
  margin: 8px 0px 0px;
  background: var(--color-background-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border);
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.goal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-md);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-primary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.header-icon {
  color: var(--color-primary);
}

.cancel-button {
  padding: var(--spacing-xs) var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-muted);
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s ease;
}

.cancel-button:hover {
  color: var(--color-text-primary);
  border-color: var(--color-text-muted);
  background: rgba(148, 163, 184, 0.05);
}

.cancel-button:active {
  transform: scale(0.98);
}

.goal-content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.goal-text {
  font-size: var(--font-size-md);
  font-weight: 500;
  color: var(--color-text-primary);
  line-height: 1.5;
  margin: 0;
}

.goal-status {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding-top: var(--spacing-sm);
  border-top: 1px solid var(--color-border);
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primary);
  animation: pulse 2s ease-in-out infinite;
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

.status-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  font-weight: 500;
}
</style>
