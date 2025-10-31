import { Rive } from "@rive-app/webgl2";
import { CspDetection } from "./cspDetection";

export class RiveAnimation {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.riveInstance = null;
    this.isLoaded = false;
    this.useFallback = false;
  }

  async load() {
    const size = 512;
    this.canvas.width = size;
    this.canvas.height = size;

    const useFallback = CspDetection.shouldUseFallback();

    if (useFallback) {
      this.useFallback = true;
      this.loadFallback();
      return Promise.resolve();
    }

    const riveSrc = chrome.runtime.getURL("public/halo.riv");

    return new Promise((resolve) => {
      try {
        this.riveInstance = new Rive({
          src: riveSrc,
          canvas: this.canvas,
          autoplay: true,
          stateMachines: "State Machine",
          fit: "contain",
          alignment: "center",
          useOffscreenRenderer: true,
          onLoad: () => {
            this.isLoaded = true;

            const inputs = this.riveInstance.stateMachineInputs("State Machine");
            if (inputs && inputs.length > 0) {
              inputs.forEach(() => {
                /* do something here */
              });
            }

            resolve();
          },
          onLoadError: () => {
            this.useFallback = true;
            this.loadFallback();
            resolve();
          },
        });
      } catch (error) {
        this.useFallback = true;
        this.loadFallback();
        resolve();
      }
    });
  }

  loadFallback() {
    const ctx = this.canvas.getContext("2d");
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    const radius = 180;

    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    gradient.addColorStop(0, "#3260e2F6");
    gradient.addColorStop(0.5, "#2781e5F1");
    gradient.addColorStop(1, "#24d0fa");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    this.canvas.style.animation = "halo-pulse 2s ease-in-out infinite";

    this.isLoaded = true;
  }

  setDisabled(value) {
    if (this.useFallback) {
      this.canvas.style.opacity = value ? "0.5" : "1";
      return;
    }
    if (!this.riveInstance || !this.isLoaded) return;
    const input = this.riveInstance.stateMachineInputs("State Machine")?.find((i) => i.name === "disabled");
    if (input) input.value = value;
  }

  setFrozen(value) {
    if (this.useFallback) return;
    if (!this.riveInstance || !this.isLoaded) return;
    const input = this.riveInstance.stateMachineInputs("State Machine")?.find((i) => i.name === "frozen");
    if (input) input.value = value;
  }

  fireTrigger(triggerName) {
    if (this.useFallback) return;
    if (!this.riveInstance || !this.isLoaded) return;
    const input = this.riveInstance.stateMachineInputs("State Machine")?.find((i) => i.name === triggerName);
    if (input) input.fire();
  }

  cleanup() {
    if (this.riveInstance) {
      this.riveInstance.cleanup();
      this.riveInstance = null;
    }
    if (this.useFallback && this.canvas) {
      const ctx = this.canvas.getContext("2d");
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.isLoaded = false;
  }
}
