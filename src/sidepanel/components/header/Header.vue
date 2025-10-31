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
  favicon: {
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
  showBackButton: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["openSettings", "collapsePanel", "back"]);

const handleOpenSettings = () => {
  emit("openSettings");
};

const handleCollapsePanel = () => {
  emit("collapsePanel");
};

const handleBack = () => {
  emit("back");
};
</script>

<template>
  <header class="sidepanel-header">
    <div class="header-controls">
      <CollapseButton :show-back="showBackButton" @collapse="handleCollapsePanel" @back="handleBack" />

      <div class="header-actions">
        <StatusPills :nano-status="nanoStatus" :cloud-status="cloudStatus" />

        <button class="btn-icon" @click="handleOpenSettings" title="Settings">
          <Settings :size="18" />
        </button>
      </div>
    </div>
    <PageInfo :url="url" :favicon="favicon" :language="language" />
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
