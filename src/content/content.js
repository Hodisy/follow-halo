import logger from "./bubble/utils/logger.js";
import { HaloBubble } from "./bubble/HaloBubble.js";
import "./bubble/styles/bubble.css";

if (window.__FOLLOW_HALO_ACTIVE__) {
  logger.warn("Content has already been injected");
  throw new Error("Follow Halo already active");
}

window.__FOLLOW_HALO_ACTIVE__ = true;

let bubble = null;
let bubbleContainer = null;

async function injectBubble() {
  if (bubble) {
    logger.warn("Bubble already injected");
    bubble.show();
    return;
  }

  bubbleContainer = document.createElement("div");
  bubbleContainer.id = "follow-halo-bubble-container";
  document.body.appendChild(bubbleContainer);

  bubble = new HaloBubble();
  await bubble.mount(bubbleContainer);

  logger.debug("Bubble injected successfully");
}

function removeBubble() {
  if (bubble) {
    bubble.destroy();
    bubble = null;
  }

  if (bubbleContainer) {
    bubbleContainer.remove();
    bubbleContainer = null;
  }

  logger.debug("Bubble removed");
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "TOGGLE_OVERLAY") {
    injectBubble();
  } else if (msg.type === "CLOSE_OVERLAY") {
    removeBubble();
  }
});

injectBubble();

logger.debug("Content script initialized");
