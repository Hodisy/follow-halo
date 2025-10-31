import { computed } from "vue";

export function useHaloDockView(halo) {
  const { currentUrl, language, nanoStatus, cloudStatus, onboarding } = halo;
  const { currentStep, goToPreviousStep, STEPS } = onboarding;

  const showBackButton = computed(() => {
    return currentStep.value !== STEPS.WELCOME && currentStep.value !== null;
  });

  const showMainPage = computed(() => {
    return currentStep.value === null;
  });

  const handleBack = () => {
    goToPreviousStep();
  };

  return {
    currentUrl,
    language,
    nanoStatus,
    cloudStatus,
    onboarding,
    showBackButton,
    showMainPage,
    handleBack,
  };
}
