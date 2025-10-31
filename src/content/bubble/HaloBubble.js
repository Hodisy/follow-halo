import { AnimationController } from "./modules/AnimationController.js";
import { DragHandler } from "./modules/DragHandler.js";
import { InactivityManager } from "./modules/InactivityManager.js";
import { RiveAnimation } from "./modules/RiveAnimation.js";
import { SpringPhysics } from "./modules/SpringPhysics.js";
import logger from "./utils/logger.js";

export class HaloBubble {
  constructor() {
    this.element = null;
    this.canvas = null;
    this.isVisible = true;

    this.riveAnimation = null;
    this.springPhysics = null;
    this.dragHandler = null;
    this.animationController = null;
    this.inactivityManager = null;

    this.handleMouseEnter = this.handleMouseEnter.bind(this);
    this.handleMouseLeave = this.handleMouseLeave.bind(this);
    this.handleClick = this.handleClick.bind(this);
  }

  createDOM() {
    this.element = document.createElement("button");
    this.element.id = "haloBubble";
    this.element.setAttribute("data-title", "Follow Halo");

    const blurLayer = document.createElement("div");
    blurLayer.className = "blur-layer";
    this.element.appendChild(blurLayer);

    this.canvas = document.createElement("canvas");
    this.canvas.className = "halo-canvas";
    this.element.appendChild(this.canvas);

    return this.element;
  }

  async init() {
    this.riveAnimation = new RiveAnimation(this.canvas);
    await this.riveAnimation.load();

    this.animationController = new AnimationController(this.riveAnimation, this.element);
    this.inactivityManager = new InactivityManager(this.animationController);

    this.springPhysics = new SpringPhysics(this.element);
    this.dragHandler = new DragHandler(this.element, this.springPhysics, this.handleClick);

    this.dragHandler.attach();
    this.element.addEventListener("mouseenter", this.handleMouseEnter);
    this.element.addEventListener("mouseleave", this.handleMouseLeave);

    this.inactivityManager.reset();

    setTimeout(() => {
      this.animationController.trigger("bright");
    }, 300);

    logger.debug("Initialized successfully");
  }

  async mount(container) {
    this.createDOM();
    container.appendChild(this.element);

    await this.init();

    await this.restorePosition();

    this.startPositionTracking();
  }

  async restorePosition() {
    try {
      const savedPosition = await chrome.runtime.sendMessage({
        type: "GET_BUBBLE_POSITION",
      });

      logger.debug("Received position from background:", savedPosition);

      if (savedPosition && savedPosition.left !== undefined && savedPosition.top !== undefined) {
        const { left, top } = savedPosition;
        const maxX = window.innerWidth - this.element.offsetWidth;
        const maxY = window.innerHeight - this.element.offsetHeight;

        const validLeft = Math.max(0, Math.min(left, maxX));
        const validTop = Math.max(0, Math.min(top, maxY));

        this.element.style.left = validLeft + "px";
        this.element.style.top = validTop + "px";
        this.element.style.right = "auto";
        this.element.style.bottom = "auto";

        logger.debug("Restored position:", { left: validLeft, top: validTop });
      } else {
        logger.debug("No saved position found, using default");
      }
    } catch (error) {
      logger.warn("Failed to restore position:", error);
    }
  }

  savePosition() {
    try {
      const left = parseInt(this.element.style.left) || this.element.offsetLeft;
      const top = parseInt(this.element.style.top) || this.element.offsetTop;

      logger.debug("Saving position:", { left, top });

      chrome.runtime.sendMessage({
        type: "SAVE_BUBBLE_POSITION",
        position: { left, top },
      });
    } catch (error) {
      logger.warn("Failed to save position:", error);
    }
  }

  startPositionTracking() {
    if (this.springPhysics) {
      this.springPhysics.onAnimationEnd = () => {
        this.savePosition();
      };
    }

    if (this.dragHandler) {
      const originalHandleMouseUp = this.dragHandler.handleMouseUp.bind(this.dragHandler);
      this.dragHandler.handleMouseUp = () => {
        const hadMovement = this.dragHandler.moved;
        originalHandleMouseUp();

        if (hadMovement && !this.springPhysics.animationId) {
          this.savePosition();
        }
      };
    }
  }

  handleMouseEnter() {
    this.inactivityManager.onMouseEnter();
  }

  handleMouseLeave() {
    this.inactivityManager.onMouseLeave();
  }

  handleClick() {
    this.hide();
  }

  show() {
    this.isVisible = true;
    this.element.classList.remove("hidden");
    this.animationController.setDisabled(false);
    this.animationController.setFrozen(false);
    this.inactivityManager.clearTimers();
    this.inactivityManager.startInactivityTimers();
  }

  hide() {
    this.isVisible = false;
    this.element.classList.add("hidden");
  }

  destroy() {
    if (this.dragHandler) {
      this.dragHandler.detach();
    }
    if (this.element) {
      this.element.removeEventListener("mouseenter", this.handleMouseEnter);
      this.element.removeEventListener("mouseleave", this.handleMouseLeave);
    }

    if (this.inactivityManager) {
      this.inactivityManager.destroy();
    }
    if (this.springPhysics) {
      this.springPhysics.stop();
    }
    if (this.riveAnimation) {
      this.riveAnimation.cleanup();
    }

    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }

    this.element = null;
    this.canvas = null;
    this.riveAnimation = null;
    this.springPhysics = null;
    this.dragHandler = null;
    this.animationController = null;
    this.inactivityManager = null;
  }
}
