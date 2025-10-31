import logger from "../bubble/utils/logger.js";

export async function captureChessboardScreenshot(options = {}) {
  const {
    format = "png",
    quality = 0.92,
    lineColor = "rgba(255,255,255,0.6)",
    textColor = "rgba(255,255,255,0.9)",
    shadowColor = "rgba(0,0,0,0.35)",
    lineWidth = 2,
  } = options;

  const response = await sendCaptureMessage({ format, quality });
  if (!response || !response.dataUrl) {
    const error = response?.error || "Unknown capture error";
    logger.warn("captureChessboardScreenshot: capture failed", error);
    throw new Error(error);
  }

  const image = await loadImage(response.dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);

  drawChessOverlay(ctx, canvas.width, canvas.height, {
    lineColor,
    textColor,
    shadowColor,
    lineWidth,
  });

  const mimeType = format === "jpeg" ? "image/jpeg" : "image/png";
  const annotatedDataUrl = canvas.toDataURL(mimeType, quality);

  return {
    width: canvas.width,
    height: canvas.height,
    original: response.dataUrl,
    annotated: annotatedDataUrl,
  };
}

function drawChessOverlay(ctx, width, height, style) {
  const { lineColor, textColor, shadowColor, lineWidth } = style;

  ctx.save();

  const dpr = window.devicePixelRatio || 1;
  ctx.lineWidth = lineWidth * dpr;
  ctx.strokeStyle = lineColor;

  const cellWidth = width / 8;
  const cellHeight = height / 8;

  ctx.beginPath();
  for (let col = 0; col <= 8; col += 1) {
    const x = Math.round(col * cellWidth) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let row = 0; row <= 8; row += 1) {
    const y = Math.round(row * cellHeight) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const fontSize = Math.max(14 * dpr, Math.min(cellWidth, cellHeight) * 0.2);
  ctx.font = `${fontSize}px "Inter", system-ui, sans-serif`;

  if (shadowColor) {
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = fontSize * 0.35;
  }

  for (let col = 0; col < 8; col += 1) {
    const letter = String.fromCharCode("a".charCodeAt(0) + col).toUpperCase();
    const x = col * cellWidth + cellWidth / 2;
    const bottomY = height - cellHeight * 0.25;
    const topY = cellHeight * 0.25;

    ctx.fillText(letter, x, bottomY);
    ctx.fillText(letter, x, topY);
  }

  for (let row = 0; row < 8; row += 1) {
    const number = (row + 1).toString();
    const y = (7 - row) * cellHeight + cellHeight / 2;
    const leftX = cellWidth * 0.2;
    const rightX = width - cellWidth * 0.2;

    ctx.fillText(number, leftX, y);
    ctx.fillText(number, rightX, y);
  }

  ctx.restore();
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = (event) => reject(new Error("Failed to load screenshot image"));
    image.src = dataUrl;
  });
}

function sendCaptureMessage(payload) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        type: "CAPTURE_PAGE_SCREENSHOT",
        ...payload,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          logger.warn("captureChessboardScreenshot: runtime error", chrome.runtime.lastError);
          resolve({ error: chrome.runtime.lastError.message });
          return;
        }
        resolve(response);
      }
    );
  });
}
