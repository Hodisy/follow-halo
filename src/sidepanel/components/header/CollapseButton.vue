<script setup>
import { Pause, ArrowLeft } from "lucide-vue-next";

const props = defineProps({
  showBack: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["collapse", "back"]);

const handleClick = () => {
  if (props.showBack) {
    emit("back");
  } else {
    emit("collapse");
  }
};
</script>

<template>
  <button
    class="btn-collapse"
    @click="handleClick"
    :title="showBack ? 'Go back' : 'Hide panel'"
  >
    <ArrowLeft v-if="showBack" :size="18" />
    <Pause v-else :size="18" />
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
