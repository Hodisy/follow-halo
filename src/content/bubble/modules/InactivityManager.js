import { INACTIVITY_DELAY, FREEZE_DELAY } from "../config/physics.js";

export class InactivityManager {
  constructor(animationController) {
    this.animationController = animationController;
    this.isHovered = false;
    this.inactivityTimer = null;
    this.freezeTimer = null;
  }

  onMouseEnter() {
    if (this.isHovered) return;

    this.isHovered = true;
    this.clearTimers();

    this.animationController.setDisabled(false);
    this.animationController.setFrozen(false);

    this.animationController.triggerEnterAnimation();
  }

  onMouseLeave() {
    this.isHovered = false;
    this.animationController.triggerLeaveAnimation();

    this.startInactivityTimers();
  }

  startInactivityTimers() {
    this.clearTimers();

    this.inactivityTimer = setTimeout(() => {
      this.animationController.setDisabled(true);

      this.freezeTimer = setTimeout(() => {
        this.animationController.setFrozen(true);
      }, FREEZE_DELAY);
    }, INACTIVITY_DELAY);
  }

  clearTimers() {
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
    if (this.freezeTimer) {
      clearTimeout(this.freezeTimer);
      this.freezeTimer = null;
    }
  }

  reset() {
    this.clearTimers();

    this.animationController.setDisabled(false);
    this.animationController.setFrozen(false);

    this.startInactivityTimers();
  }

  destroy() {
    this.clearTimers();
  }
}
