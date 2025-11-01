import { ref } from "vue";
import logger from "../utils/logger.js";
import promptService from "../services/PromptService.js";
import { launchConfetti } from "../utils/confetti.js";

export function useCompletion(chat, parseJsonSafely) {
  const completionResponse = ref(null);
  let completionTriggered = false;

  const triggerCompletionCelebration = async (goal, pageContext, todos) => {
    try {
      const systemPrompt =
        promptService.getPrompt("completion_response_agent") ??
        "You celebrate completion of the user's goal and provide optional next steps as JSON.";

      const payload = JSON.stringify({
        goal,
        pageContext,
        todos: todos.map((todo) => ({ text: todo.text, completed: todo.completed })),
      });

      const result = await chat.create({
        system: systemPrompt,
        messages: payload,
        preferLocal: true,
        allowFallback: true,
        webSearch: false,
      });

      if (result?.ok && result.text) {
        const parsed = parseJsonSafely(result.text);
        if (parsed?.message) {
          completionResponse.value = {
            message: parsed.message,
            tone: parsed.tone ?? "celebratory",
            nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps.filter(Boolean) : [],
          };
          launchConfetti();
          return;
        }
      }
    } catch (error) {
      logger.warn("Completion prompt failed", error);
    }

    completionResponse.value = {
      message: "Goal completed! Great work.",
      tone: "celebratory",
      nextSteps: [],
    };
    launchConfetti();
  };

  const handleCompletionState = async (todos, goal, pageContext) => {
    if (!todos.length) {
      completionResponse.value = null;
      completionTriggered = false;
      return;
    }

    const allCompleted = todos.every((item) => item.completed);
    if (allCompleted && !completionTriggered) {
      completionTriggered = true;
      await triggerCompletionCelebration(goal, pageContext, todos);
    } else if (!allCompleted && completionTriggered) {
      completionTriggered = false;
      completionResponse.value = null;
    }
  };

  const resetCompletion = () => {
    completionResponse.value = null;
    completionTriggered = false;
  };

  return {
    completionResponse,
    handleCompletionState,
    triggerCompletionCelebration,
    resetCompletion,
  };
}
