<script setup>
import { useOnBoardingView } from "../../view-logic/OnBoardingView.js";
import CloudSetup from "./steps/CloudSetup.vue";
import NanoSetup from "./steps/NanoSetup.vue";
import Summary from "./steps/Summary.vue";
import Welcome from "./steps/Welcome.vue";

const props = defineProps({
  onboarding: {
    type: Object,
    required: true,
  },
});

const { currentStep, selectedMode, nanoAvailable, STEPS, hasEnvApiKey, goToNextStep, completeOnboarding } =
  props.onboarding;

const { handleNanoStatus, handleSkipToCloudOnly, handleApiKeyValidated } = useOnBoardingView(props.onboarding);
</script>

<template>
  <div class="onboarding">
    <Welcome v-if="currentStep === STEPS.WELCOME" @next="goToNextStep" />
    <CloudSetup
      v-else-if="currentStep === STEPS.API_KEY"
      :has-env-api-key="hasEnvApiKey"
      :onboarding="props.onboarding"
      @api-key-validated="handleApiKeyValidated"
      @next="goToNextStep"
      @skip="handleSkipToCloudOnly"
    />
    <NanoSetup
      v-else-if="currentStep === STEPS.NANO_CHECK"
      :onboarding="props.onboarding"
      @nano-status="handleNanoStatus"
      @next="goToNextStep"
      @skip="handleSkipToCloudOnly"
    />

    <Summary
      v-else-if="currentStep === STEPS.SUMMARY"
      :selected-mode="selectedMode"
      :nano-available="nanoAvailable"
      @complete="completeOnboarding"
    />
  </div>
</template>

<style scoped>
.onboarding {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding-left: 24px;
  padding-right: 24px;
}
</style>
