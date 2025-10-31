<script setup>
import Header from "./components/header/Header.vue";
import MainPage from "./components/main/MainPage.vue";
import OnBoarding from "./components/onboarding/OnBoarding.vue";
import { useHaloDockView } from "./view-logic/HaloDockView.js";

const props = defineProps({
  halo: {
    type: Object,
    required: true,
  },
});

const {
  currentUrl,
  currentFaviconUrl,
  language,
  nanoStatus,
  cloudStatus,
  onboarding,
  showBackButton,
  showMainPage,
  handleBack,
} = useHaloDockView(props.halo);
</script>

<template>
  <div class="halo-dock">
    <Header
      :url="currentUrl"
      :favicon="currentFaviconUrl"
      :language="language"
      :nano-status="nanoStatus"
      :cloud-status="cloudStatus"
      :show-back-button="showBackButton"
      @back="handleBack"
    ></Header>
    <OnBoarding v-if="!showMainPage" :onboarding="onboarding" />
    <MainPage v-else />
  </div>
</template>

<style scoped>
.halo-dock {
  padding: var(--spacing-lg) var(--spacing-xs);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  gap: 18px;
  height: 100%;
}
</style>
