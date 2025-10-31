<script setup>
import { CheckCircle, Shield, Key, Sparkles } from "lucide-vue-next";
import { useSummaryView } from "../../../view-logic/SummaryView.js";

const props = defineProps({
  selectedMode: {
    type: String,
    required: true,
  },
  nanoAvailable: {
    type: Boolean,
    default: null,
  },
});

const emit = defineEmits(["complete"]);

const handleComplete = () => {
  emit("complete");
};

const { privacyLevel } = useSummaryView(props);
</script>

<template>
  <div class="summary-step">
    <div class="header">
      <div class="success-icon-container">
        <CheckCircle :size="48" class="success-icon" />
      </div>
      <h3 class="title">You're all set!</h3>
    </div>

    <div class="summary-container">
      <div class="summary-section">
        <h4 class="section-title">Your Configuration</h4>

        <div class="summary-cards">
          <div class="summary-card">
            <div class="card-icon privacy" :style="{ background: privacyLevel.color }">
              <Shield :size="20" />
            </div>
            <div class="card-content">
              <p class="card-label">Privacy Level</p>
              <p class="card-value">
                <span>{{ privacyLevel.level }}</span>
                <span class="card-description">{{
                  privacyLevel.level === "High" ? "On-device privacy mode" : "Standard cloud privacy"
                }}</span>
              </p>
            </div>
          </div>
          <div class="summary-card">
            <div class="card-icon provider">
              <Key :size="20" />
            </div>
            <div class="card-content">
              <p class="card-label">Cloud Provider</p>
              <p class="card-value">
                <span>Gemini</span>
                <span class="card-description">API key stored securely</span>
              </p>
            </div>
          </div>
        </div>
      </div>
      <div class="summary-section">
        <h4 class="section-title">What's Next?</h4>
        <ul class="next-steps">
          <li>
            <CheckCircle :size="16" />
            <span>Tell Halo what you want to accomplish</span>
          </li>
          <li>
            <CheckCircle :size="16" />
            <span>Follow the visual guidance on your screen</span>
          </li>
          <li>
            <CheckCircle :size="16" />
            <span>Complete tasks faster with AI assistance</span>
          </li>
        </ul>
      </div>
    </div>

    <button class="complete-button" @click="handleComplete">
      <Sparkles :size="18" class="sparkle-icon" />
      <span>Start Using Halo</span>
    </button>
  </div>
</template>

<style scoped>
.summary-step {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 18px;
}

.header {
  text-align: center;
}

.success-icon-container {
  display: flex;
  justify-content: center;
  margin-bottom: var(--spacing-lg);
}

.success-icon {
  color: #10b981;
  animation: success-pop 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes success-pop {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.title {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-sm);
}

.summary-container {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xl);
  flex: 1;
  overflow-y: auto;
}

.summary-section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.summary-section:last-child {
  margin-top: 8px;
}

.section-title {
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text-secondary);
  margin: 0;
}

.summary-cards {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.summary-card {
  display: flex;
  gap: var(--spacing-lg);
  padding: var(--spacing-md);
  background: var(--color-bg-secondary);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: all 0.2s ease;
}

.summary-cards:has(.summary-card:hover) .summary-card:not(:hover) {
  transform: scale(0.95);
  opacity: 0.7;
}

.summary-card:hover {
  border-color: var(--color-primary);
}

.card-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: white;
}

.card-icon.mode {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
}

.card-icon.provider {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
}

.card-content {
  flex: 1;
}

.card-label {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin: 0 0 4px;
  letter-spacing: 0.5px;
}

.card-value {
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.card-value > span:first-child {
  font-weight: 600;
}

.card-description {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  font-weight: 400;
  line-height: 1.4;
}

.next-steps {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.next-steps li {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  font-size: var(--font-size-md);
  color: var(--color-text-secondary);
  padding: var(--spacing-md);
  background: var(--color-bg-secondary);
  border-radius: var(--radius-sm);
  transition: all 0.2s ease;
}

.next-steps:has(li:hover) li:not(:hover) {
  transform: scale(0.95);
  opacity: 0.7;
}

.next-steps li:hover {
  background: var(--gradient-primary-light);
}

.next-steps li svg {
  color: #10b981;
  flex-shrink: 0;
}

.complete-button {
  width: 100%;
  padding: 14px 24px;
  background: var(--gradient-primary);
  border: none;
  border-radius: var(--radius-lg);
  color: white;
  font-size: var(--font-size-lg);
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-md);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
  position: relative;
}

.complete-button::before {
  content: "";
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: var(--gradient-shine);
  transition: left 0.5s;
}

.complete-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4);
}

.complete-button:hover::before {
  left: 100%;
}

.sparkle-icon {
  animation: sparkle 2s ease-in-out infinite;
}

@keyframes sparkle {
  0%,
  100% {
    transform: rotate(0deg) scale(1);
    opacity: 1;
  }
  25% {
    transform: rotate(-10deg) scale(1.1);
    opacity: 0.8;
  }
  50% {
    transform: rotate(10deg) scale(1);
    opacity: 1;
  }
  75% {
    transform: rotate(-5deg) scale(1.05);
    opacity: 0.9;
  }
}
</style>
