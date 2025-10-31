import { ref, computed, onMounted } from "vue";
import STORAGE from "../../config/storageKeys.js";
import storageService from "../../services/StorageService.js";
import geminiService from "../../services/GeminiService.js";
import nanoService from "../../services/NanoService.js";
import logger from "../../utils/logger.js";

const STEPS = {
  WELCOME: "welcome",
  API_KEY: "api-key",
  NANO_CHECK: "nano-check",
  SUMMARY: "summary",
};

const CLOUD_PROVIDERS = {
  GEMINI: "gemini",
};

const currentStep = ref(STEPS.WELCOME);
const selectedMode = ref(null); // null | 'nano' | 'cloud-only'
const nanoAvailable = ref(null); // null | true | false
const apiKeyValidation = ref({
  isValidating: false,
  status: null, // null | 'success' | 'error'
  message: "",
});
const cloudApiKey = ref("");
const nanoCheck = ref({
  isChecking: false,
  status: null, // null | 'available' | 'unavailable'
  errorMessage: "",
  requiresDownload: false,
});

export const useOnboarding = () => {
  onMounted(async () => {
    try {
      const completed = await storageService.get(STORAGE.onboardingCompleted);
      if (completed === true) {
        currentStep.value = null;
        return;
      }

      const [storedStep, storedMode, storedNanoAvailable, storedCloudApiKey] = await Promise.all([
        storageService.get(STORAGE.onboardingCurrentStep),
        storageService.get(STORAGE.onboardingSelectedMode),
        storageService.get(STORAGE.onboardingNanoAvailable),
        storageService.get(STORAGE.cloudApiKey),
      ]);

      if (storedStep && Object.values(STEPS).includes(storedStep)) {
        currentStep.value = storedStep;
      }
      if (storedMode !== undefined && storedMode !== null) {
        selectedMode.value = storedMode;
      }
      if (storedNanoAvailable !== undefined && storedNanoAvailable !== null) {
        nanoAvailable.value = storedNanoAvailable;
      }
      if (typeof storedCloudApiKey === "string" && storedCloudApiKey.trim() !== "") {
        cloudApiKey.value = storedCloudApiKey;
      }

      logger.debug("Onboarding state loaded:", {
        currentStep: currentStep.value,
        selectedMode: selectedMode.value,
        nanoAvailable: nanoAvailable.value,
        hasCloudApiKey: Boolean(cloudApiKey.value),
      });
    } catch (error) {
      logger.error("Error loading onboarding state:", error);
    }
  });
  const goToNextStep = async () => {
    switch (currentStep.value) {
      case STEPS.WELCOME:
        currentStep.value = STEPS.API_KEY;
        break;

      case STEPS.API_KEY:
        currentStep.value = STEPS.NANO_CHECK;
        break;

      case STEPS.NANO_CHECK:
        currentStep.value = STEPS.SUMMARY;
        break;

      case STEPS.SUMMARY:
        break;

      default:
        break;
    }

    try {
      await storageService.set(STORAGE.onboardingCurrentStep, currentStep.value);
    } catch (error) {
      logger.error("Error saving current step:", error);
    }
  };

  const goToPreviousStep = async () => {
    switch (currentStep.value) {
      case STEPS.API_KEY:
        currentStep.value = STEPS.WELCOME;
        break;

      case STEPS.NANO_CHECK:
        currentStep.value = STEPS.API_KEY;
        break;

      case STEPS.SUMMARY:
        currentStep.value = STEPS.NANO_CHECK;
        break;

      default:
        break;
    }

    try {
      await storageService.set(STORAGE.onboardingCurrentStep, currentStep.value);
    } catch (error) {
      logger.error("Error saving current step:", error);
    }
  };

  const setMode = async (mode) => {
    selectedMode.value = mode;

    try {
      await storageService.set(STORAGE.onboardingSelectedMode, mode);
    } catch (error) {
      logger.error("Error saving selected mode:", error);
    }
  };

  const setCloudAvailability = async (available) => {
    try {
      await storageService.set(STORAGE.cloudEnabled, true);
    } catch (error) {
      logger.error("Error saving nano availability:", error);
    }
  };

  const setNanoAvailability = async (available) => {
    nanoAvailable.value = available;

    try {
      await storageService.set(STORAGE.onboardingNanoAvailable, available);
      await Promise.all([storageService.set(STORAGE.nanoEnabled, available)]);
    } catch (error) {
      logger.error("Error saving nano availability:", error);
    }
  };

  const completeOnboarding = async () => {
    try {
      await storageService.set(STORAGE.onboardingCompleted, true);
      currentStep.value = null;
      logger.debug("Onboarding completed and saved to storage");
    } catch (error) {
      logger.error("Error saving onboarding completion:", error);
    }
  };

  const resetOnboarding = async () => {
    currentStep.value = STEPS.WELCOME;
    selectedMode.value = null;
    nanoAvailable.value = null;
    cloudApiKey.value = "";
    try {
      await Promise.all([
        storageService.set(STORAGE.onboardingCompleted, false),
        storageService.set(STORAGE.onboardingCurrentStep, STEPS.WELCOME),
        storageService.set(STORAGE.onboardingSelectedMode, null),
        storageService.set(STORAGE.onboardingNanoAvailable, null),
        storageService.set(STORAGE.cloudApiKey, null),
      ]);
      logger.debug("Onboarding reset");
    } catch (error) {
      logger.error("Error resetting onboarding:", error);
    }
  };

  const validateApiKey = async (apiKey) => {
    if (!apiKey || !apiKey.trim()) {
      apiKeyValidation.value = {
        isValidating: false,
        status: "error",
        message: "Please enter an API key",
      };
      return false;
    }

    apiKeyValidation.value = {
      isValidating: true,
      status: null,
      message: "",
    };

    try {
      const isValid = await geminiService.validateApiKey(apiKey);

      if (isValid) {
        apiKeyValidation.value = {
          isValidating: false,
          status: "success",
          message: "Gemini API key validated successfully!",
        };
        cloudApiKey.value = apiKey;

        await Promise.all([
          storageService.set(STORAGE.cloudApiKey, apiKey),
          storageService.set(STORAGE.cloudProvider, CLOUD_PROVIDERS.GEMINI),
          storageService.set(STORAGE.cloudEnabled, true),
        ]);

        logger.debug("API key validated and saved to storage");

        return {
          provider: CLOUD_PROVIDERS.GEMINI,
          apiKey: apiKey,
        };
      } else {
        apiKeyValidation.value = {
          isValidating: false,
          status: "error",
          message: "Invalid Gemini API key. Please check and try again.",
        };
        return false;
      }
    } catch (error) {
      apiKeyValidation.value = {
        isValidating: false,
        status: "error",
        message: error.message || "Failed to validate API key",
      };
      logger.error("Error validating API key:", error);
      return false;
    }
  };

  const checkNanoAvailability = async () => {
    nanoCheck.value = {
      isChecking: true,
      status: null,
      errorMessage: "",
      requiresDownload: false,
    };

    try {
      const result = await nanoService.isBasicAvailable();

      if (result.available) {
        nanoCheck.value = {
          isChecking: false,
          status: "available",
          errorMessage: "",
          requiresDownload: result.requiresDownload || false,
        };

        logger.debug("Nano is available and saved to storage");
        return true;
      } else {
        nanoCheck.value = {
          isChecking: false,
          status: "unavailable",
          errorMessage: result.error || "Nano is not available",
          requiresDownload: false,
        };

        await setNanoAvailability(false);

        logger.warn("Nano is unavailable:", result.error);
        return false;
      }
    } catch (error) {
      nanoCheck.value = {
        isChecking: false,
        status: "unavailable",
        errorMessage: error.message || "Failed to check Nano availability",
        requiresDownload: false,
      };

      logger.error("Error checking Nano availability:", error);
      return false;
    }
  };

  const isFirstStep = computed(() => currentStep.value === STEPS.WELCOME);
  const isLastStep = computed(() => currentStep.value === STEPS.SUMMARY);

  const hasEnvApiKey = computed(() => {
    const envKey = import.meta.env.VITE_CLOUD_API_KEY;
    return envKey && envKey.trim() !== "";
  });

  return {
    /* State */
    currentStep,
    selectedMode,
    nanoAvailable,
    apiKeyValidation,
    cloudApiKey,
    nanoCheck,
    STEPS,

    /* Computed */
    isFirstStep,
    isLastStep,
    hasEnvApiKey,

    /* Methods */
    goToNextStep,
    goToPreviousStep,
    setMode,
    setCloudAvailability,
    setNanoAvailability,
    completeOnboarding,
    resetOnboarding,
    validateApiKey,
    checkNanoAvailability,
  };
};
