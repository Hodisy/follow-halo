<script setup>
import { ref } from "vue";
import { Send } from "lucide-vue-next";

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
  placeholder: {
    type: String,
    default: "What would you like to learn?",
  },
});

const emit = defineEmits(["submit"]);

const inputText = ref("");

const handleSubmit = () => {
  if (!inputText.value.trim() || props.disabled) return;

  emit("submit", inputText.value.trim());
  inputText.value = "";
};

const handleKeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSubmit();
  }
};

const setInput = (text) => {
  inputText.value = text;
};

defineExpose({ setInput });
</script>

<template>
  <div class="chat-input-container">
    <div class="input-wrapper">
      <textarea
        v-model="inputText"
        :placeholder="placeholder"
        :disabled="disabled"
        class="chat-textarea"
        rows="1"
        @keydown="handleKeydown"
      />
      <button class="send-button" :disabled="!inputText.trim() || disabled" @click="handleSubmit">
        <Send :size="16" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.chat-input-container {
  margin-top: auto;
  padding-top: var(--spacing-lg);
}

.input-wrapper {
  display: flex;
  align-items: flex-end;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--color-background);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: var(--transition-base);
}

.input-wrapper:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.chat-textarea {
  flex: 1;
  border: none;
  outline: none;
  resize: none;
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  background: transparent;
  font-family: inherit;
  line-height: 1.5;
  max-height: 120px;
  overflow-y: auto;
}

.chat-textarea::placeholder {
  color: var(--color-muted);
}

.chat-textarea:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.send-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-md);
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: var(--transition-base);
  flex-shrink: 0;
}

.send-button:hover:not(:disabled) {
  background: var(--color-tertiary);
  transform: scale(1.05);
}

.send-button:active:not(:disabled) {
  transform: scale(0.95);
}

.send-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  background: var(--color-muted);
}
</style>
