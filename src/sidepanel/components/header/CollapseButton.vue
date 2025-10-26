<script setup>
import { Pause } from "lucide-vue-next";

const emit = defineEmits(["collapse"]);

const handleCollapse = () => {
  emit("collapse");
};
</script>

<template>
  <button class="btn-collapse" @click="handleCollapse" title="Hide panel">
    <Pause :size="18" />
  </button>
</template>

<style scoped>
.btn-collapse {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-xs);
  background: transparent;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: var(--transition-base);
  color: var(--color-text-secondary);
}

.btn-collapse:hover {
  background: var(--color-purple-light);
  color: var(--color-purple);
}

.btn-collapse:active {
  transform: scale(0.95);
}
</style>
