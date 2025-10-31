<script setup>
import { Shield, CheckCircle, XCircle, Loader, ExternalLink, AlertCircle } from "lucide-vue-next";
import { useNanoSetupView } from "../../../view-logic/NanoSetupView.js";

const props = defineProps({
  onboarding: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["nano-status", "next", "skip"]);

const { isChecking, checkStatus, errorMessage, requiresDownload, checkNanoAvailability } = useNanoSetupView(
  props.onboarding
);

const handleContinueWithNano = () => {
  emit("nano-status", true);
  emit("next");
};

const handleSkipToCloudOnly = () => {
  emit("nano-status", false);
  emit("skip");
};

const openChromeFlags = () => {
  chrome.tabs.create({ url: "chrome://flags/#optimization-guide-on-device-model" });
};
</script>

<template>
  <div class="nano-check-step">
    <div class="header">
      <div class="mode-icon nano">
        <Shield :size="48" />
      </div>
      <h3 class="title">Checking Local AI availability</h3>
      <p class="description">We're verifying if your browser supports privacy-focused local AI</p>
    </div>
    <div v-if="isChecking || checkStatus === 'checking' || checkStatus === null" class="status-container checking">
      <Loader :size="48" class="spinner" />
      <p class="status-text">Checking your browser capabilities...</p>
    </div>
    <div v-else-if="checkStatus === 'available'" class="status-container success">
      <CheckCircle :size="24" class="success-icon" />
      <h4 class="status-title">Local AI is ready!</h4>
      <p class="status-text">
        Your browser supports privacy-focused local AI. Your screen data will stay on your device.
      </p>
      <div class="benefits">
        <div class="benefit-item">
          <CheckCircle :size="16" />
          <span>Maximum privacy protection</span>
        </div>
        <div class="benefit-item">
          <CheckCircle :size="16" />
          <span>Faster visual analysis</span>
        </div>
        <div class="benefit-item">
          <CheckCircle :size="16" />
          <span>Lower API costs</span>
        </div>
      </div>
    </div>
    <div v-else-if="checkStatus === 'unavailable'" class="status-container error">
      <XCircle :size="24" class="error-icon" />
      <h4 class="status-title">Local AI not available</h4>
      <p class="status-text">{{ errorMessage }}</p>
      <div class="info-box">
        <div class="info-content">
          <div class="info-title-section">
            <AlertCircle :size="16" />
            <p class="info-title">How to enable Local AI</p>
          </div>
          <ol class="info-steps">
            <li>Open<code>chrome://flags</code></li>
            <li>Search<code>prompt-api-for-gemini-nano-multimodal-input</code></li>
            <li>Set it to<code>Enabled</code></li>
            <li>Restart Chrome</li>
          </ol>
        </div>
      </div>
    </div>
    <div v-if="checkStatus === 'available'" class="actions">
      <button class="primary-button" @click="handleContinueWithNano">Continue with Local AI</button>
      <button class="secondary-button" @click="handleSkipToCloudOnly">Use Cloud Only instead</button>
      <p class="warning-text">Cloud-only mode will send screenshots to your cloud provider</p>
    </div>
    <div v-else-if="checkStatus === 'unavailable'" class="actions">
      <button class="secondary-button" @click="openChromeFlags">
        <ExternalLink :size="16" />
        Open Chrome Flags
      </button>
      <button class="primary-button" @click="handleSkipToCloudOnly">Continue with Cloud Only</button>
      <p class="warning-text">Cloud-only mode will send screenshots to your cloud provider</p>
    </div>
  </div>
</template>

<style scoped>
.nano-check-step {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 20px;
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

.mode-icon.nano {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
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

.status-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  border-radius: var(--radius-lg);
  text-align: center;
  flex: 1;
}

.status-container.checking {
  background: var(--color-bg-secondary);
}

.status-container.success {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.05) 100%);
  border: 2px solid rgba(16, 185, 129, 0.3);
}

.status-container.error {
  background: var(--color-bg-secondary);
  border: 2px solid var(--color-border);
}

.spinner {
  animation: spin 1s linear infinite;
  color: var(--color-primary);
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.success-icon {
  color: #10b981;
}

.error-icon {
  color: #ef4444;
}

.status-title {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.status-text {
  font-size: var(--font-size-md);
  color: var(--color-text-secondary);
  margin: 0;
  line-height: 1.5;
}

.benefits {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-md);
}

.benefit-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: #10b981;
  text-align: left;
}

.info-box {
  padding: var(--spacing-lg);
  background: var(--color-bg-tertiary);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--color-primary);
  display: flex;
  gap: var(--spacing-md);
  text-align: left;
}

.info-content {
  flex: 1;
}

.info-title-section {
  display: flex;
  gap: 2px;
}

.info-title {
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-sm);
}

.info-steps {
  margin: 0;
  padding-left: 12px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: 1.5;
}

.info-steps code {
  background: var(--color-bg-secondary);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  font-family: monospace;
  font-size: 8px;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  width: 100%;
}

.primary-button,
.secondary-button {
  width: 100%;
  padding: 14px 24px;
  border: none;
  border-radius: var(--radius-lg);
  font-size: var(--font-size-lg);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
}

.primary-button {
  background: var(--gradient-primary);
  color: white;
}

.primary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4);
}

.secondary-button {
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  border: 2px solid var(--color-border);
}

.secondary-button:hover {
  border-color: var(--color-primary);
  background: var(--gradient-primary-light);
}

.warning-text {
  font-size: 10px;
  color: var(--color-text-muted);
  margin: 0;
  text-align: center;
}
</style>
