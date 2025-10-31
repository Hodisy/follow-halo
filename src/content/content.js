import logger from "./bubble/utils/logger.js";
import { HaloBubble } from "./bubble/HaloBubble.js";
import { getDomSummary } from "./tools/domSanitizer.js";
import { applyHighlightEffect, HighlightEffect } from "./tools/highlightEffects.js";
import { registerHaloBubble, unregisterHaloBubble, moveHaloTo, toggleHaloVisibility } from "./tools/haloControl.js";
import { captureChessboardScreenshot } from "./tools/screenshotTool.js";
import "./bubble/styles/bubble.css";

if (window.__FOLLOW_HALO_ACTIVE__) {
  logger.warn("Content has already been injected");
  throw new Error("Follow Halo already active");
}

window.__FOLLOW_HALO_ACTIVE__ = true;

const haloTools = (window.__HALO_DEVTOOLS__ = window.__HALO_DEVTOOLS__ || {});
haloTools.applyHighlightEffect = applyHighlightEffect;
haloTools.HighlightEffect = HighlightEffect;
haloTools.moveHaloTo = moveHaloTo;
haloTools.toggleHaloVisibility = toggleHaloVisibility;
haloTools.captureChessboardScreenshot = captureChessboardScreenshot;
haloTools.getHaloVisibility = () => (bubble ? bubble.isVisible : false);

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
  registerHaloBubble(bubble);

  logger.debug("Bubble injected successfully");
}

function removeBubble() {
  if (bubble) {
    unregisterHaloBubble(bubble);
    bubble.destroy();
    bubble = null;
  }

  if (bubbleContainer) {
    bubbleContainer.remove();
    bubbleContainer = null;
  }

  logger.debug("Bubble removed");
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "TOGGLE_OVERLAY") {
    injectBubble();
  } else if (msg.type === "CLOSE_OVERLAY") {
    removeBubble();
  } else if (msg.type === "HALO_SET_VISIBILITY") {
    toggleHaloVisibility({ visible: Boolean(msg.visible) });
    sendResponse({ visible: bubble ? bubble.isVisible : false });
    return true;
  } else if (msg.type === "HALO_TOGGLE_VISIBILITY") {
    toggleHaloVisibility({});
    sendResponse({ visible: bubble ? bubble.isVisible : false });
    return true;
  } else if (msg.type === "HALO_GET_VISIBILITY") {
    sendResponse({ visible: bubble ? bubble.isVisible : false });
    return true;
  } else if (msg.type === "CAPTURE_SCREENSHOT") {
    captureChessboardScreenshot()
      .then((result) => {
        sendResponse({
          original: result.original,
          annotated: result.annotated,
          width: result.width,
          height: result.height,
        });
      })
      .catch((error) => {
        logger.error("Screenshot capture failed", error);
        sendResponse({ error: error.message });
      });
    return true;
  }
  return undefined;
});

injectBubble();

logger.debug("Content script initialized");
