import logger from "../utils/logger.js";
import promptService from "../services/PromptService.js";
import { sendContentMessage } from "../utils/contentMessaging.js";

export function useElementLocator(chat) {
  const requestGridCellFromPrompt = async (
    match,
    todoText,
    goal,
    pageContext,
    findElementForMatch,
    normalizeElement,
    fallbackRect,
    parseJson
  ) => {
    try {
      const systemPrompt =
        promptService.getPrompt("ui_element_locator") ??
        "You map DOM element descriptions to 8x8 grid coordinates (row/column, top-left is 1,1).";

      const elementSummary = findElementForMatch(match);
      const payload = JSON.stringify({
        goal,
        step: todoText,
        pageContext,
        element: elementSummary ? normalizeElement(elementSummary) : null,
        fallbackRect,
      });

      const result = await chat.create({
        system: systemPrompt,
        messages: payload,
        preferLocal: true,
        allowFallback: false,
        webSearch: false,
      });

      if (result?.ok && result.text) {
        const parsed = parseJson(result.text);
        if (parsed?.gridCell && typeof parsed.gridCell.row === "number" && typeof parsed.gridCell.column === "number") {
          return parsed.gridCell;
        }
      }
    } catch (error) {
      logger.warn("Grid locator prompt failed", error);
    }
    return null;
  };

  const moveMascotToGridCell = async (gridCell, { animate = true } = {}) => {
    if (!gridCell) {
      return;
    }
    try {
      await sendContentMessage({
        type: "HALO_MOVE_TO_GRID_CELL",
        gridCell,
        animate,
      });
    } catch (error) {
      logger.warn("Failed to move Halo mascot", error);
    }
  };

  const locateElementAndGetGrid = async (targetPayload) => {
    if (!targetPayload) {
      return { gridCell: null, rect: null };
    }

    try {
      const response = await sendContentMessage({
        type: "HALO_LOCATE_ELEMENT",
        ...targetPayload,
        highlight: false,
      });

      if (response?.ok) {
        return {
          gridCell: response.gridCell || null,
          rect: response.rect || null,
        };
      }
    } catch (error) {
      logger.warn("Failed to locate element", error);
    }

    return { gridCell: null, rect: null };
  };

  return {
    requestGridCellFromPrompt,
    moveMascotToGridCell,
    locateElementAndGetGrid,
  };
}
