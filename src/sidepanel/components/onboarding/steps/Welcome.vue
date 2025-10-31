<script setup>
import { ref, onBeforeUnmount } from "vue";
import { Lightbulb, Target, Zap, Sparkles } from "lucide-vue-next";

const emit = defineEmits(["next"]);

const haloRingActive = ref(false);
let haloRingResetTimeout;

const handleHaloRingClick = () => {
  haloRingActive.value = false;

  if (haloRingResetTimeout) {
    clearTimeout(haloRingResetTimeout);
    haloRingResetTimeout = undefined;
  }

  requestAnimationFrame(() => {
    haloRingActive.value = true;
    haloRingResetTimeout = setTimeout(() => {
      haloRingActive.value = false;
      haloRingResetTimeout = undefined;
    }, 600);
  });
};

onBeforeUnmount(() => {
  if (haloRingResetTimeout) {
    clearTimeout(haloRingResetTimeout);
  }
});
</script>

<template>
  <div class="welcome-step">
    <div class="onboarding-header">
      <h3 class="onboarding-title">Smart guidance starts here</h3>
      <p class="onboarding-description">Privacy-first AI-powered guidance for any web app</p>
      <div class="halo-logo">
        <div class="halo-ring" :class="{ 'halo-ring--active': haloRingActive }" @click="handleHaloRingClick"></div>
        <div class="halo-dot"></div>
      </div>
    </div>

    <div class="onboarding-body">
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

      <button class="start-button" @click="emit('next')">
        <Sparkles :size="18" class="sparkle-icon" />
        <span>Begin the Experience</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.welcome-step {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
}

.onboarding-header {
  text-align: center;
  width: 100%;
}

.onboarding-body {
  text-align: center;
  width: 100%;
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
  cursor: pointer;
  box-shadow: 0 0 0 rgba(59, 130, 246, 0.25);
  transition: box-shadow 0.3s ease;
}

.halo-ring::after {
  content: "";
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 2px solid var(--color-primary);
  opacity: 0;
  transform: scale(0.95);
  pointer-events: none;
}

.halo-ring--active {
  box-shadow: 0 0 14px rgba(59, 130, 246, 0.35);
}

.halo-ring--active::after {
  animation: halo-ring-click 0.6s ease-out;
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

@keyframes halo-ring-click {
  0% {
    opacity: 0.45;
    transform: scale(0.95);
  }
  100% {
    opacity: 0;
    transform: scale(2.35);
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
}

.feature-item {
  display: flex;
  gap: var(--spacing-lg);
  padding: var(--spacing-sm);
  align-items: flex-start;
  transition: all 0.2s ease;
}

.features:has(.feature-item:hover) .feature-item:not(:hover) {
  transform: scale(0.95);
  opacity: 0.7;
}

.feature-item:hover {
  border-color: var(--color-primary);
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
  text-align: start;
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
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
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
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4);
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
