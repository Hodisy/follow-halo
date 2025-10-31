<script setup>
import { computed } from "vue";
import { Globe } from "lucide-vue-next";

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
});

const displayUrl = computed(() => {
  if (!props.url) return "Loading...";
  try {
    const url = new URL(props.url);
    return url.hostname.replace("www.", "");
  } catch {
    return props.url;
  }
});
</script>

<template>
  <div class="page-info">
    <div class="url-section">
      <img
        v-if="favicon"
        :src="favicon"
        class="favicon"
        alt="Site icon"
        @error="$event.target.style.display = 'none'"
      />
      <Globe v-else :size="14" class="favicon-fallback" />
      <span class="url-text">{{ displayUrl }}</span>
    </div>
    <div class="language-badge">
      {{ props.language }}
    </div>
  </div>
</template>

<style scoped>
.page-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md) var(--spacing-lg);
  background: var(--gradient-primary-light);
  border-radius: var(--radius-md);
  gap: var(--spacing-lg);
}

.url-section {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  flex: 1;
  min-width: 0;
}

.favicon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  border-radius: 2px;
}

.favicon-fallback {
  color: var(--color-muted);
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  border-radius: 2px;
}

.url-text {
  font-size: var(--font-size-md);
  color: var(--color-text-secondary);
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.language-badge {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  background: var(--color-background);
  padding: 2px var(--spacing-md);
  border-radius: var(--radius-sm);
  font-weight: 500;
  flex-shrink: 0;
}
</style>
