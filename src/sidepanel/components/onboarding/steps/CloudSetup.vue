<script setup>
import { AlertCircle, CheckCircle, Cloud, ExternalLink, Eye, EyeOff, Loader } from "lucide-vue-next";
import { useCloudSetupView } from "../../../view-logic/CloudSetupView.js";

const props = defineProps({
  hasEnvApiKey: {
    type: Boolean,
    required: true,
  },
  onboarding: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["api-key-validated", "next", "skip"]);

const { apiKey, showApiKey, isValidating, validationStatus, validationMessage, toggleShowApiKey, validateApiKey } =
  useCloudSetupView(props.onboarding);

const handleContinue = async () => {
  if (validationStatus.value === "success") {
    emit("next");
  } else {
    const result = await validateApiKey();
    if (result) {
      emit("api-key-validated", result);
    }
  }
};

const handleSkip = () => {
  emit("skip");
};

const openGeminiDocs = () => {
  window.open("https://aistudio.google.com/app/apikey", "_blank");
};
</script>

<template>
  <div class="cloud-setup-step">
    <div class="header">
      <div class="mode-icon cloud">
        <Cloud :size="48" />
      </div>
      <h3 class="title">Connect Cloud AI</h3>
      <p class="description">
        Cloud AI handles tools knowledge, while Gemini Nano runs on-device to keep your screen 100% private.
      </p>
    </div>

    <div class="form-container">
      <div class="form-group">
        <div class="label-container">
          <label class="form-label">Gemini API Key</label>
          <span class="label-hint">Why? Fetches tasks from apps like Jira, Notion, etc.</span>
        </div>
        <div class="api-key">
          <div class="input-container">
            <input
              v-model="apiKey"
              :type="showApiKey ? 'text' : 'password'"
              class="form-input"
              placeholder="AIzaSy..."
              @keyup.enter="handleContinue"
            />
            <button class="toggle-visibility" @click="toggleShowApiKey" type="button">
              <Eye v-if="!showApiKey" :size="18" />
              <EyeOff v-else :size="18" />
            </button>
          </div>

          <div v-if="validationStatus" class="validation-message" :class="validationStatus">
            <CheckCircle v-if="validationStatus === 'success'" :size="14" />
            <AlertCircle v-if="validationStatus === 'error'" :size="14" />
            <span>{{ validationMessage }}</span>
          </div>
          <div v-else class="privacy-note">
            <div class="privacy-icon">
              <CheckCircle :size="16" />
            </div>
            <p>Your API key stays on your device and is never shared</p>
          </div>
        </div>
      </div>
    </div>

    <div class="info-box">
      <div class="info-icon">
        <Cloud :size="16" />
      </div>
      <div class="info-content">
        <p class="info-title">Need an API key?</p>
        <p class="info-text">Gemini offers a generous free tier. Get your key in seconds-no credit card required.</p>
        <button class="link-button" @click="openGeminiDocs">
          <ExternalLink :size="14" />
          Get Free API Key
        </button>
      </div>
    </div>
    <div class="actions">
      <button class="skip-button" @click="handleSkip" :disabled="!props.hasEnvApiKey">
        Use preconfigured API key instead
      </button>
      <button class="primary-button" :disabled="isValidating" @click="handleContinue">
        <Loader v-if="isValidating" :size="18" class="spinner" />
        <span v-if="validationStatus === 'success'">Continue</span>
        <span v-else>{{ isValidating ? "Validating..." : "Validate & Continue" }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.cloud-setup-step {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 24px;
}

.header {
  text-align: center;
}

.mode-icon {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto var(--spacing-lg);
}

.mode-icon.cloud {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
}

.title {
  font-size: 15px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-sm);
}

.description {
  font-size: 12px;
  color: var(--color-text-muted);
  margin: 0;
  line-height: 1.5;
}

.description strong {
  color: var(--color-text-primary);
  font-weight: 600;
}

.form-container {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  flex: 1;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.label-container {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-sm);
}

.form-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.label-hint {
  font-size: 9px;
  color: var(--color-text-muted);
  font-weight: 400;
  font-style: italic;
}

.form-input {
  width: 100%;
  padding: 12px var(--spacing-lg);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-size: var(--font-size-md);
  transition: all 0.2s ease;
}

.form-input:focus {
  outline: none;
  border-color: var(--color-primary);
  background: var(--color-bg-primary);
}

.input-container {
  position: relative;
  display: flex;
  align-items: center;
}

.form-input {
  padding-right: 48px;
}

.toggle-visibility {
  position: absolute;
  right: 12px;
  background: none;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s ease;
}

.toggle-visibility:hover {
  color: var(--color-text-primary);
}

.api-key {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}

.validation-message {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  padding: var(--spacing-sm);
  border-radius: var(--radius-sm);
}

.validation-message.success {
  color: #10b981;
  background: rgba(16, 185, 129, 0.1);
}

.validation-message.error {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
}

.info-box {
  padding: var(--spacing-lg);
  background: var(--color-bg-tertiary);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--color-primary);
  display: flex;
  gap: var(--spacing-md);
}

.info-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

.info-content {
  flex: 1;
}

.info-title {
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 4px;
}

.info-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 0 0 var(--spacing-sm);
  line-height: 1.4;
}

.link-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: var(--gradient-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.link-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.privacy-note {
  display: flex;
  gap: var(--spacing-sm);
  padding: var(--spacing-md);
  background: rgba(16, 185, 129, 0.05);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: 1.4;
}

.privacy-icon {
  color: #10b981;
  flex-shrink: 0;
}

.privacy-note p {
  margin: 0;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.primary-button {
  width: 100%;
  padding: 14px 24px;
  background: var(--gradient-primary);
  border: none;
  border-radius: var(--radius-lg);
  color: white;
  font-size: var(--font-size-lg);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
}

.primary-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.primary-button:not(:disabled):hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4);
}

.skip-button {
  width: 100%;
  padding: 10px 24px;
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: color 0.2s ease;
  text-decoration: underline;
  text-decoration-style: dotted;
  text-underline-offset: 3px;
}

.skip-button:hover {
  color: var(--color-text-secondary);
}

.skip-button:disabled {
  color: var(--color-muted);
  cursor: not-allowed;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
