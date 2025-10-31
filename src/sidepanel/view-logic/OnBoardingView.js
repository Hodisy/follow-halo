import { ref } from "vue";

export function useOnBoardingView(onboarding) {
  const apiKeyData = ref(null);

  const handleNanoStatus = (available) => {
    onboarding.setNanoAvailability(available);
    onboarding.setMode("nano");
  };

  const handleSkipToCloudOnly = () => {
    onboarding.setMode("cloud-only");
    onboarding.setCloudAvailability(true);
    onboarding.setNanoAvailability(false);
    onboarding.goToNextStep();
  };

  const handleApiKeyValidated = (data) => {
    apiKeyData.value = data;
  };

  return {
    apiKeyData,
    handleNanoStatus,
    handleSkipToCloudOnly,
    handleApiKeyValidated,
  };
}
