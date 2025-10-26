import { Rive } from "@rive-app/webgl2";

export class RiveAnimation {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.riveInstance = null;
    this.isLoaded = false;
  }

  async load() {
    const riveSrc = chrome.runtime.getURL("public/halo.riv");

    const size = 512;
    this.canvas.width = size;
    this.canvas.height = size;

    return new Promise((resolve, reject) => {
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
          onLoadError: (err) => {
            console.error("Failed to load Halo Bubble file:", err);
            reject(err);
          },
        });
      } catch (error) {
        console.error("Error creating Halo Bubble instance:", error);
        reject(error);
      }
    });
  }

  setDisabled(value) {
    if (!this.riveInstance || !this.isLoaded) return;
    const input = this.riveInstance.stateMachineInputs("State Machine")?.find((i) => i.name === "disabled");
    if (input) input.value = value;
  }

  setFrozen(value) {
    if (!this.riveInstance || !this.isLoaded) return;
    const input = this.riveInstance.stateMachineInputs("State Machine")?.find((i) => i.name === "frozen");
    if (input) input.value = value;
  }

  fireTrigger(triggerName) {
    if (!this.riveInstance || !this.isLoaded) return;
    const input = this.riveInstance.stateMachineInputs("State Machine")?.find((i) => i.name === triggerName);
    if (input) input.fire();
  }

  cleanup() {
    if (this.riveInstance) {
      this.riveInstance.cleanup();
      this.riveInstance = null;
    }
    this.isLoaded = false;
  }
}
