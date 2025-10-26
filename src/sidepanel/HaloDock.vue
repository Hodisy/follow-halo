<script setup>
import Header from "./components/header/Header.vue";
import OnBoarding from "./components/onboarding/OnBoarding.vue";
import { useHalo } from "./hooks/useHalo.js";

const { currentUrl, language, nanoStatus, cloudStatus } = useHalo();
</script>

<template>
  <div class="halo-dock">
    <Header :url="currentUrl" :language="language" :nano-status="nanoStatus" :cloud-status="cloudStatus" />
    <OnBoarding />
  </div>
</template>

<style scoped>
.halo-dock {
  padding: var(--spacing-lg) var(--spacing-xs);
  display: flex;
  flex-direction: column;
  gap: 18px;
  height: 100%;
}
</style>
