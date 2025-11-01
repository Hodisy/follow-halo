import logger from "./bubble/utils/logger.js";
import { HaloBubble } from "./bubble/HaloBubble.js";
import { getDomSummary, resolveLocator } from "./tools/domSanitizer.js";
import { applyHighlightEffect, HighlightEffect, clearAllHighlightEffects } from "./tools/highlightEffects.js";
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
  } else if (msg.type === "HALO_GET_SANITIZED_DOM") {
    try {
      const summary = getDomSummary(msg.options || {});
      sendResponse({ ok: true, summary });
    } catch (error) {
      logger.error("Failed to build DOM summary", error);
      sendResponse({ ok: false, error: error.message });
    }
    return true;
  } else if (msg.type === "HALO_LOCATE_ELEMENT") {
    try {
      const element = resolveElementFromMessage(msg);
      if (!element) {
        sendResponse({ ok: false, error: "Element not found" });
        return true;
      }

      const rect = element.getBoundingClientRect();
      const gridCell = convertRectToGridCell(rect);

      if (msg.highlight === true) {
        const effectName = normalizeEffectName(msg.effect) || HighlightEffect.HALO_BLUE;
        applyHighlightEffect(element, effectName);
      }

      sendResponse({
        ok: true,
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
        gridCell,
      });
    } catch (error) {
      logger.error("Failed to locate element", error);
      sendResponse({ ok: false, error: error.message });
    }
    return true;
  } else if (msg.type === "HALO_HIGHLIGHT_ELEMENT") {
    try {
      const element = resolveElementFromMessage(msg);
      if (!element) {
        sendResponse({ ok: false, error: "Element not found" });
        return true;
      }
      const effectName = normalizeEffectName(msg.effect) || HighlightEffect.HALO_BLUE;
      const applied = applyHighlightEffect(element, effectName);
      sendResponse({ ok: applied });
    } catch (error) {
      logger.error("Failed to highlight element", error);
      sendResponse({ ok: false, error: error.message });
    }
    return true;
  } else if (msg.type === "HALO_CLEAR_HIGHLIGHTS") {
    try {
      const cleared = clearAllHighlightEffects();
      sendResponse({ ok: cleared });
    } catch (error) {
      logger.error("Failed to clear highlights", error);
      sendResponse({ ok: false, error: error.message });
    }
    return true;
  } else if (msg.type === "HALO_MOVE_TO_GRID_CELL") {
    try {
      const square = gridCellToChessSquare(msg.gridCell);
      if (!square) {
        sendResponse({ ok: false, error: "Invalid grid cell" });
        return true;
      }
      const position = moveHaloTo({ cell: square, animate: msg.animate !== false });
      sendResponse({ ok: Boolean(position), square, position });
    } catch (error) {
      logger.error("Failed to move halo", error);
      sendResponse({ ok: false, error: error.message });
    }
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

function resolveElementFromMessage(msg) {
  if (msg.selector && typeof msg.selector === "string") {
    try {
      const node = document.querySelector(msg.selector);
      if (node instanceof Element) {
        return node;
      }
    } catch (error) {
      logger.warn("Invalid selector provided", msg.selector, error);
    }
  }

  if (msg.locator && typeof msg.locator === "object") {
    const byLocator = resolveLocator(msg.locator);
    if (byLocator instanceof Element) {
      return byLocator;
    }
  }

  return null;
}

function convertRectToGridCell(rect) {
  if (!rect || typeof rect.left !== "number" || typeof rect.top !== "number") {
    return null;
  }

  const cellWidth = window.innerWidth / 8;
  const cellHeight = window.innerHeight / 8;

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const column = Math.min(8, Math.max(1, Math.floor(centerX / cellWidth) + 1));
  const row = Math.min(8, Math.max(1, Math.floor(centerY / cellHeight) + 1));

  return { row, column };
}

function gridCellToChessSquare(gridCell) {
  if (
    !gridCell ||
    typeof gridCell.row !== "number" ||
    typeof gridCell.column !== "number" ||
    Number.isNaN(gridCell.row) ||
    Number.isNaN(gridCell.column)
  ) {
    return null;
  }

  const columnIndex = Math.min(8, Math.max(1, Math.round(gridCell.column))) - 1;
  const rowIndexFromTop = Math.min(8, Math.max(1, Math.round(gridCell.row))) - 1;

  const columnLetter = String.fromCharCode("a".charCodeAt(0) + columnIndex);
  const chessRow = 8 - rowIndexFromTop;

  return `${columnLetter}${chessRow}`;
}

function normalizeEffectName(effect) {
  if (!effect || typeof effect !== "string") {
    return null;
  }
  const normalized = effect.trim().toUpperCase();
  switch (normalized) {
    case "HALO_PINK":
      return HighlightEffect.HALO_PINK;
    case "HALO_GREEN":
      return HighlightEffect.HALO_GREEN;
    case "HALO_BLUE":
      return HighlightEffect.HALO_BLUE;
    case "BLUR_FOCUS":
      return HighlightEffect.BLUR_FOCUS;
    default:
      return HighlightEffect.HALO_BLUE;
  }
}
