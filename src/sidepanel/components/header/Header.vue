<script setup>
import { Settings } from "lucide-vue-next";
import StatusPills from "./StatusPills.vue";
import PageInfo from "./PageInfo.vue";
import CollapseButton from "./CollapseButton.vue";

const props = defineProps({
  url: {
    type: String,
    default: null,
  },
  language: {
    type: String,
    default: "en-US",
  },
  nanoStatus: {
    type: String,
    default: "disabled", // 'disabled', 'active', 'processing', 'error'
  },
  cloudStatus: {
    type: String,
    default: "disabled",
  },
});

const emit = defineEmits(["openSettings", "collapsePanel"]);

const handleOpenSettings = () => {
  emit("openSettings");
};

const handleCollapsePanel = () => {
  emit("collapsePanel");
};
</script>

<template>
  <header class="sidepanel-header">
    <div class="header-controls">
      <CollapseButton @collapse="handleCollapsePanel" />

      <div class="header-actions">
        <StatusPills :nano-status="nanoStatus" :cloud-status="cloudStatus" />

        <button class="btn-icon" @click="handleOpenSettings" title="Settings">
          <Settings :size="18" />
        </button>
      </div>
    </div>
    <PageInfo :url="url" :language="language" />
  </header>
</template>

<style scoped>
.sidepanel-header {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  background: var(--color-background);
  padding-top: var(--spacing-xs);
}

.header-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-lg);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}
</style>
