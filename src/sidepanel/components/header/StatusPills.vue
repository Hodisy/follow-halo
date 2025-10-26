<script setup>
import { Cpu, Cloud } from "lucide-vue-next";

const props = defineProps({
  nanoStatus: {
    // 'disabled', 'active', 'processing', 'error'
    type: String,
    default: "disabled",
    validator: (value) => ["disabled", "active", "processing", "error"].includes(value),
  },
  cloudStatus: {
    // 'disabled', 'active', 'processing', 'error'
    type: String,
    default: "disabled",
    validator: (value) => ["disabled", "active", "processing", "error"].includes(value),
  },
});
</script>

<template>
  <div class="status-pills">
    <div class="pill" :class="nanoStatus">
      <Cpu :size="14" />
      <span>Nano</span>
    </div>

    <div class="pill" :class="cloudStatus">
      <Cloud :size="14" />
      <span>Cloud</span>
    </div>
  </div>
</template>

<style scoped>
.status-pills {
  display: flex;
  gap: var(--spacing-sm);
  align-items: center;
}
</style>
