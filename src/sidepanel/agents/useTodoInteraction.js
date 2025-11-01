import { ref } from "vue";
import logger from "../utils/logger.js";
import { sendContentMessage } from "../utils/contentMessaging.js";

export function useTodoInteraction(domAnalysis, elementLocator) {
  let hoveredTodoIndex = null;

  const highlightMatch = async (match, effect = "HALO_GREEN") => {
    const targetPayload = domAnalysis.combineTargetPayload(match);
    if (!targetPayload) {
      return;
    }
    try {
      await sendContentMessage({
        type: "HALO_HIGHLIGHT_ELEMENT",
        effect,
        ...targetPayload,
      });
    } catch (error) {
      logger.warn("Failed to highlight element", error);
    }
  };

  const clearHighlights = () => {
    sendContentMessage({ type: "HALO_CLEAR_HIGHLIGHTS" }).catch((error) => {
      logger.warn("Failed to clear highlights", error);
    });
  };

  const handleTodoHover = async (index, todoText, goal, pageContext) => {
    hoveredTodoIndex = index;

    if (!todoText) {
      return;
    }

    const analysis = await domAnalysis.getDomAnalysisForIndex(index, todoText, goal, pageContext);
    if (!analysis?.match) {
      return;
    }

    if (hoveredTodoIndex !== index) {
      return;
    }

    const targetPayload = domAnalysis.combineTargetPayload(analysis.match);
    if (!targetPayload) {
      return;
    }

    const { gridCell: domGridCell, rect } = await elementLocator.locateElementAndGetGrid(targetPayload);

    const aiGridCell = await elementLocator.requestGridCellFromPrompt(
      analysis.match,
      todoText,
      goal,
      pageContext,
      domAnalysis.findElementSummaryForMatch,
      domAnalysis.normalizeElementForPrompt,
      rect,
      domAnalysis.parseJsonSafely
    );

    let finalGridCell = domGridCell;
    if (!finalGridCell && aiGridCell) {
      finalGridCell = aiGridCell;
    } else if (
      domGridCell &&
      aiGridCell &&
      (domGridCell.row !== aiGridCell.row || domGridCell.column !== aiGridCell.column)
    ) {
      logger.debug("Grid locator disagreement", { dom: domGridCell, ai: aiGridCell });
    }

    if (finalGridCell) {
      await elementLocator.moveMascotToGridCell(finalGridCell, { animate: true });
    }
  };

  const handleTodoLeave = (index) => {
    if (hoveredTodoIndex === index) {
      hoveredTodoIndex = null;
    }
  };

  const handleToggleTodo = async (index, todos, goal, pageContext) => {
    if (index < 0 || index >= todos.length) {
      return;
    }

    const todo = todos[index];
    if (!todo) {
      return;
    }

    const nextState = !todo.completed;
    todo.completed = nextState;

    const analysis = await domAnalysis.getDomAnalysisForIndex(index, todo.text, goal, pageContext);
    if (analysis?.match) {
      const targetPayload = domAnalysis.combineTargetPayload(analysis.match);

      if (nextState && targetPayload) {
        await highlightMatch(analysis.match, "HALO_GREEN");

        try {
          const { gridCell } = await elementLocator.locateElementAndGetGrid(targetPayload);
          if (gridCell) {
            await elementLocator.moveMascotToGridCell(gridCell, { animate: true });
          }
        } catch (error) {
          logger.warn("Failed to relocate Halo on todo completion", error);
        }
      } else if (!nextState) {
        clearHighlights();
      }
    }
  };

  return {
    handleTodoHover,
    handleTodoLeave,
    handleToggleTodo,
    highlightMatch,
    clearHighlights,
  };
}
