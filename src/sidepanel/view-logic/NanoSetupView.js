import { computed, onMounted } from "vue";

export function useNanoSetupView(onboarding) {
  const checkNanoAvailability = async () => {
    return await onboarding.checkNanoAvailability();
  };

  const isChecking = computed(() => onboarding.nanoCheck.value.isChecking);
  const checkStatus = computed(() => onboarding.nanoCheck.value.status);
  const errorMessage = computed(() => onboarding.nanoCheck.value.errorMessage);
  const requiresDownload = computed(() => onboarding.nanoCheck.value.requiresDownload);

  onMounted(() => {
    checkNanoAvailability();
  });

  return {
    isChecking,
    checkStatus,
    errorMessage,
    requiresDownload,
    checkNanoAvailability,
  };
}
