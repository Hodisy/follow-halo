<script setup>
import { ref, watch } from "vue";
import { Send } from "lucide-vue-next";

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
  currentTask: {
    type: String,
    default: "",
  },
});

const emit = defineEmits(["submit"]);

const input = ref("");

watch(
  () => props.currentTask,
  (newTask) => {
    input.value = newTask;
  }
);

const handleSubmit = () => {
  const task = input.value.trim();
  if (!task || props.disabled) return;

  emit("submit", task);
  input.value = "";
};

const handleKeydown = (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    handleSubmit();
  }
};
</script>

<template>
  <div class="task-input-container">
    <div class="input-wrapper">
      <input
        v-model="input"
        type="text"
        class="task-input"
        placeholder="What would you like help with?"
        :disabled="disabled"
        @keydown="handleKeydown"
      />
      <button class="submit-btn" :disabled="disabled || !input.trim()" @click="handleSubmit">
        <Send :size="16" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.task-input-container {
  width: 100%;
}

.input-wrapper {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm);
  background: var(--color-background);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition: var(--transition-base);
}

.input-wrapper:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.task-input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  padding: var(--spacing-sm);
}

.task-input::placeholder {
  color: var(--color-muted);
}

.task-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.submit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-md);
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: var(--transition-base);
}

.submit-btn:hover:not(:disabled) {
  background: var(--color-secondary);
  transform: scale(1.05);
}

.submit-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.submit-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
