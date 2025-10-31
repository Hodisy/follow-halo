import logger from "../bubble/utils/logger.js";

let currentBubble = null;

export function registerHaloBubble(bubbleInstance) {
  currentBubble = bubbleInstance;
}

export function unregisterHaloBubble(bubbleInstance) {
  if (!bubbleInstance || bubbleInstance === currentBubble) {
    currentBubble = null;
  }
}

export function getHaloBubble() {
  return currentBubble;
}

export function moveHaloTo(options = {}) {
  const bubble = getHaloBubble();
  if (!bubble || !bubble.element) {
    logger.warn("Halo bubble is not available");
    return null;
  }

  const { width, height } = bubble.getSize();
  const target = calculateTargetPosition(options, width, height);
  if (!target) {
    logger.warn("unable to calculate a target position", options);
    return null;
  }

  const { animate = true, ensureVisible = true } = options;
  const position = bubble.moveTo(target.left, target.top, { animate, ensureVisible });
  logger.debug("moved halo", { options, position });
  return position;
}

export function toggleHaloVisibility(options = {}) {
  const bubble = getHaloBubble();
  if (!bubble || !bubble.element) {
    logger.debug("halo bubble is not available");
    return null;
  }
  const { visible } = options;
  const result = bubble.toggleVisibility(visible);
  logger.debug("updated visibility", { visible: result });
  return result;
}

export function isHaloVisible() {
  const bubble = getHaloBubble();
  return bubble ? bubble.isVisible === true : false;
}

function calculateTargetPosition(options, width, height) {
  let left = null;
  let top = null;

  if (typeof options.left === "number") {
    left = options.left;
  } else if (typeof options.right === "number") {
    left = window.innerWidth - options.right - width;
  }

  if (typeof options.top === "number") {
    top = options.top;
  } else if (typeof options.bottom === "number") {
    top = window.innerHeight - options.bottom - height;
  }

  if (typeof left !== "number" || typeof top !== "number") {
    const chessSquare = options.chess || options.square || options.cell;
    if (typeof chessSquare === "string") {
      const squarePosition = computeChessboardPosition(chessSquare.trim(), width, height);
      if (squarePosition) {
        left = squarePosition.left;
        top = squarePosition.top;
      }
    }
  }

  if (typeof left !== "number" || typeof top !== "number") {
    return null;
  }

  return {
    left,
    top,
  };
}

function computeChessboardPosition(square, bubbleWidth, bubbleHeight) {
  if (!square || square.length < 2) {
    return null;
  }

  const columnLetter = square[0].toLowerCase();
  const rowPart = square.slice(1);
  const columnIndex = columnLetter.charCodeAt(0) - "a".charCodeAt(0);
  const rowIndex = parseInt(rowPart, 10) - 1;

  if (Number.isNaN(columnIndex) || Number.isNaN(rowIndex)) {
    return null;
  }

  if (columnIndex < 0 || columnIndex > 7 || rowIndex < 0 || rowIndex > 7) {
    return null;
  }

  const cellWidth = window.innerWidth / 8;
  const cellHeight = window.innerHeight / 8;

  const centerX = columnIndex * cellWidth + cellWidth / 2;
  const centerY = (7 - rowIndex) * cellHeight + cellHeight / 2;

  return {
    left: centerX - bubbleWidth / 2,
    top: centerY - bubbleHeight / 2,
  };
}
