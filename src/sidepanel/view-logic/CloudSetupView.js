import { ref, computed, watch } from "vue";

export function useCloudSetupView(onboarding) {
  const apiKey = ref(onboarding.cloudApiKey ? onboarding.cloudApiKey.value || "" : "");
  const showApiKey = ref(false);
  const lastValidatedKey = ref(
    onboarding.apiKeyValidation && onboarding.apiKeyValidation.value.status === "success" ? apiKey.value : null
  );

  watch(
    () => (onboarding.cloudApiKey ? onboarding.cloudApiKey.value : ""),
    (newKey) => {
      const nextValue = typeof newKey === "string" ? newKey : "";
      if (nextValue !== apiKey.value) {
        apiKey.value = nextValue;
      }
      if (onboarding.apiKeyValidation.value.status === "success") {
        lastValidatedKey.value = nextValue;
      }
    },
    { immediate: true }
  );

  watch(apiKey, (newKey) => {
    if (onboarding.apiKeyValidation.value.status === "success" && newKey !== lastValidatedKey.value) {
      onboarding.apiKeyValidation.value = {
        isValidating: false,
        status: null,
        message: "",
      };
      lastValidatedKey.value = null;
    }
  });

  const toggleShowApiKey = () => {
    showApiKey.value = !showApiKey.value;
  };

  const validateApiKey = async () => {
    const result = await onboarding.validateApiKey(apiKey.value);
    if (result) {
      lastValidatedKey.value = apiKey.value;
    }
    return result;
  };

  const isValidating = computed(() => onboarding.apiKeyValidation.value.isValidating);
  const validationStatus = computed(() => onboarding.apiKeyValidation.value.status);
  const validationMessage = computed(() => onboarding.apiKeyValidation.value.message);

  return {
    apiKey,
    showApiKey,
    isValidating,
    validationStatus,
    validationMessage,
    toggleShowApiKey,
    validateApiKey,
  };
}
