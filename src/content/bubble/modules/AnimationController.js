import logger from "../helper/logger.js";
import { TRIGGERS_ON_ENTER, TRIGGERS_ON_LEAVE, getRandomWeightedTrigger } from "../config/animations.js";

export class AnimationController {
  constructor(riveAnimation, element) {
    this.riveAnimation = riveAnimation;
    this.element = element;
  }

  triggerEnterAnimation() {
    const randomTrigger = getRandomWeightedTrigger(TRIGGERS_ON_ENTER);
    logger.debug(`Trigger ENTER: ${randomTrigger}`);
    this.riveAnimation.fireTrigger(randomTrigger);
  }

  triggerLeaveAnimation() {
    const randomTrigger = getRandomWeightedTrigger(TRIGGERS_ON_LEAVE);
    logger.debug(`Trigger LEAVE: ${randomTrigger}`);
    this.riveAnimation.fireTrigger(randomTrigger);
  }

  trigger(triggerName) {
    logger.debug(`Manual trigger: ${triggerName}`);
    this.riveAnimation.fireTrigger(triggerName);
  }

  setDisabled(value) {
    logger.debug(`Set disabled: ${value}`);
    this.riveAnimation.setDisabled(value);
  }

  setFrozen(value) {
    logger.debug(`Set frozen: ${value}`);
    this.riveAnimation.setFrozen(value);

    if (value) {
      this.element.classList.add("frozen");
    } else {
      this.element.classList.remove("frozen");
    }
  }
}
