<script setup>
import { CircleDot, CircleDotDashed, Settings } from "lucide-vue-next";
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
  haloVisible: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["openSettings", "collapsePanel", "back", "toggleHalo"]);

const handleOpenSettings = () => {
  emit("openSettings");
};

const handleCollapsePanel = () => {
  emit("collapsePanel");
};

const handleBack = () => {
  emit("back");
};

const handleToggleHalo = () => {
  emit("toggleHalo");
};
</script>

<template>
  <header class="sidepanel-header">
    <div class="header-controls">
      <CollapseButton :show-back="showBackButton" @collapse="handleCollapsePanel" @back="handleBack" />

      <div class="header-actions">
        <StatusPills :nano-status="nanoStatus" :cloud-status="cloudStatus" />

        <div class="header-buttons">
          <button
            class="btn-icon halo-toggle"
            :class="{ 'halo-toggle--active': haloVisible }"
            @click="handleToggleHalo"
            :aria-pressed="haloVisible"
            title="Toggle Halo bubble"
          >
            <CircleDotDashed v-if="haloVisible" :size="18" />
            <CircleDot v-else :size="18" />
          </button>

          <button class="btn-icon" @click="handleOpenSettings" title="Settings">
            <Settings :size="18" />
          </button>
        </div>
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

.header-buttons {
  display: flex;
  align-items: center;
  margin-left: 8px;
  margin-right: 8px;
  gap: 8px;
}

.halo-toggle {
  transition: color 0.2s ease, background-color 0.2s ease;
}

.halo-toggle--active {
  color: var(--color-accent);
  background-color: color-mix(in srgb, var(--color-accent) 12%, transparent);
}
</style>
