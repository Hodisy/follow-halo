<script setup>
import { Lightbulb, Target, Zap, Sparkles } from "lucide-vue-next";

const emit = defineEmits(["start-experience"]);

const handleStartExperience = () => {
  emit("start-experience");
};
</script>

<template>
  <div class="onboarding">
    <div class="onboarding-header">
      <h3 class="onboarding-title">Smart guidance starts here</h3>
      <p class="onboarding-description">Privacy-first AI-powered guidance for any web app</p>
      <div class="halo-logo">
        <div class="halo-ring"></div>
        <div class="halo-dot"></div>
      </div>
    </div>
    <div>
      <div class="features">
        <div class="feature-item">
          <div class="feature-icon">
            <Lightbulb :size="18" />
          </div>
          <div class="feature-content">
            <span class="feature-title">Smart guidance</span>
            <span class="feature-text">Understands your goal and breaks it into steps</span>
          </div>
        </div>

        <div class="feature-item">
          <div class="feature-icon">
            <Target :size="18" />
          </div>
          <div class="feature-content">
            <span class="feature-title">Visual highlights</span>
            <span class="feature-text">Shows exactly where to click on the page</span>
          </div>
        </div>

        <div class="feature-item">
          <div class="feature-icon">
            <Zap :size="18" />
          </div>
          <div class="feature-content">
            <span class="feature-title">Adaptive learning</span>
            <span class="feature-text">Adjusts when the UI changes or updates</span>
          </div>
        </div>
      </div>
      <button class="start-button" @click="handleStartExperience">
        <Sparkles :size="18" class="sparkle-icon" />
        <span>Begin the Experience</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.onboarding {
  display: flex;
  flex-direction: column;
  height: 100%;
  justify-content: center;
  align-items: space-between;
}

.onboarding-header {
  text-align: center;
}

.halo-logo {
  width: 48px;
  height: 48px;
  margin: 64px auto;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.halo-ring {
  position: absolute;
  width: 48px;
  height: 48px;
  border: 3px solid var(--color-primary);
  border-radius: 50%;
  opacity: 0.3;
  animation: pulse-ring 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

.halo-dot {
  width: var(--spacing-lg);
  height: var(--spacing-lg);
  background: var(--gradient-primary);
  border-radius: 50%;
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.4);
}

@keyframes pulse-ring {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.3;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.5;
  }
}

.onboarding-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-sm);
}

.onboarding-description {
  font-size: var(--font-size-md);
  color: var(--color-text-muted);
  margin: 0;
  line-height: 1.5;
}

.features {
  display: flex;
  flex-direction: column;
  gap: var(--font-size-lg);
}

.feature-item {
  display: flex;
  gap: var(--spacing-lg);
  align-items: flex-start;
}

.feature-icon {
  width: 36px;
  height: 36px;
  background: var(--gradient-primary-light);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary);
  flex-shrink: 0;
}

.feature-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
}

.feature-title {
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.feature-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.4;
}

.start-button {
  margin-top: 36px;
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
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3), 0 0 0 0 rgba(59, 130, 246, 0.5);
  position: relative;
  overflow: hidden;
}

.start-button::before {
  content: "";
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: var(--gradient-shine);
  transition: left 0.5s;
}

.start-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4), 0 0 0 0 rgba(59, 130, 246, 0.5);
}

.start-button:hover::before {
  left: 100%;
}

.start-button:active {
  transform: translateY(0);
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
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
