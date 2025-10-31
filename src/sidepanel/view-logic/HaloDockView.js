import { computed, onMounted, watch } from "vue";

export function useHaloDockView(halo) {
  const {
    currentUrl,
    currentFaviconUrl,
    language,
    nanoStatus,
    cloudStatus,
    chat,
    onboarding,
    vision,
    haloVisible,
    setHaloVisibility,
    toggleHaloVisibility,
    refreshHaloVisibility,
  } = halo;
  const { currentStep, goToPreviousStep, completeOnboarding, STEPS } = onboarding;

  const showBackButton = computed(() => {
    return currentStep.value !== STEPS.WELCOME && currentStep.value !== null;
  });

  const showMainPage = computed(() => {
    return currentStep.value === null;
  });

  const handleBack = () => {
    goToPreviousStep();
  };

  onMounted(async () => {
    await refreshHaloVisibility();
    await setHaloVisibility(showMainPage.value);
  });

  watch(
    showMainPage,
    async (value) => {
      await setHaloVisibility(value);
    },
    { immediate: false }
  );

  const handleCompleteOnboarding = async (...args) => {
    const result = await completeOnboarding(...args);
    await setHaloVisibility(true);
    return result;
  };

  return {
    currentUrl,
    currentFaviconUrl,
    language,
    nanoStatus,
    cloudStatus,
    chat,
    onboarding: {
      ...onboarding,
      completeOnboarding: handleCompleteOnboarding,
    },
    vision,
    haloVisible,
    toggleHaloVisibility,
    showBackButton,
    showMainPage,
    handleBack,
  };
}
