import { ref } from "vue";
import logger from "../utils/logger.js";
import promptService from "../services/PromptService.js";

export function useMainPageView(props, emit) {
  const currentTask = ref("");
  const submittedTask = ref("");
  const isProcessing = ref(false);

  const nanoContent = ref("");
  const nanoStatus = ref("idle");

  const cloudContent = ref("");
  const cloudStatus = ref("idle");
  const webSearchResults = ref([]);

  const todos = ref([]);
  const todosLoading = ref(false);

  const streamingSuggestions = ref([]);
  const suggestionsStreaming = ref(false);

  const showLlmBoxes = ref(false);

  const handleSuggestionSelect = (suggestion) => {
    currentTask.value = suggestion;
  };

  const toggleLlmBoxes = (value) => {
    showLlmBoxes.value = value;
    emit("update:showLlmBoxes", value);
  };

  const handleTaskSubmit = async (task) => {
    currentTask.value = task;
    submittedTask.value = task;
    await startDualLlmStreaming(task);
  };

  const startDualLlmStreaming = async (task) => {
    if (!task || isProcessing.value) return;

    isProcessing.value = true;
    nanoStatus.value = "processing";
    cloudStatus.value = "processing";
    nanoContent.value = "";
    cloudContent.value = "";
    webSearchResults.value = [];
    todos.value = [];
    todosLoading.value = true;

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab) {
        throw new Error("No active tab found");
      }

      logger.debug("Starting nano vision analysis");
      const visionResult = await props.vision.captureAndAnalyze(tab.id);

      const pageContext = props.vision.buildPageContext(props.currentUrl, props.language, visionResult.summary);

      nanoContent.value = `Vision Analysis:\n${visionResult.summary}\n\nAnonymized Context:\n${pageContext}`;
      nanoStatus.value = "completed";

      logger.debug("Starting cloud web search");

      const searchPrompt = `User goal: ${task}

${pageContext}

Please search the web for relevant information to help accomplish this goal.`;

      const searchStream = props.chat.stream({
        system: promptService.getPrompt("research-assistant") ?? "You are a helpful research assistant",
        messages: searchPrompt,
        preferLocal: false,
        webSearch: true,
        allowFallback: true,
      });

      let searchResults = "";

      for await (const chunk of searchStream) {
        if (!chunk.ok) {
          logger.error("Cloud search error:", chunk.error);
          cloudStatus.value = "error";
          cloudContent.value = chunk.error || "An error occurred";
          break;
        }

        if (chunk.chunk) {
          searchResults += chunk.chunk;
          cloudContent.value = searchResults;
        }

        if (chunk.searchResults && Array.isArray(chunk.searchResults)) {
          webSearchResults.value = chunk.searchResults;
        }

        if (chunk.done) {
          logger.debug("Generating todo list from search results");

          const todoSchema = {
            type: "OBJECT",
            properties: {
              todos: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    text: { type: "STRING" },
                    completed: { type: "BOOLEAN" },
                  },
                },
              },
            },
            required: ["todos"],
          };

          const todoPrompt = `Based on the following research and page context, create a step-by-step todo list to help the user accomplish their goal.

User goal: ${task}

${pageContext}

Research findings:
${searchResults}

Create 3-5 actionable steps as a todo list. Each todo should start with completed: false.`;

          const todoStream = props.chat.stream({
            system:
              promptService.getPrompt("todo-assistant") ??
              "You are a helpful assistant that creates actionable todo lists",
            messages: todoPrompt,
            jsonSchema: todoSchema,
            preferLocal: false,
            webSearch: false,
            allowFallback: true,
          });

          let todoText = "";

          for await (const todoChunk of todoStream) {
            if (!todoChunk.ok) {
              logger.error("Todo generation error:", todoChunk.error);
              cloudStatus.value = "error";
              cloudContent.value += "\n\nError generating todos: " + (todoChunk.error || "Unknown error");
              break;
            }

            if (todoChunk.chunk) {
              todoText += todoChunk.chunk;
            }

            if (todoChunk.done) {
              cloudStatus.value = "completed";

              if (todoChunk.data && todoChunk.data.todos) {
                todos.value = todoChunk.data.todos;
                todosLoading.value = false;
              }
            }
          }
        }
      }
    } catch (error) {
      logger.error("Dual LLM streaming error:", error);
      nanoStatus.value = "error";
      cloudStatus.value = "error";
      nanoContent.value = error.message;
      cloudContent.value = error.message;
    } finally {
      isProcessing.value = false;
      todosLoading.value = false;
    }
  };

  const handleRegenerate = () => {
    currentTask.value = "";
    submittedTask.value = "";
    isProcessing.value = false;
    nanoStatus.value = "idle";
    cloudStatus.value = "idle";
    nanoContent.value = "";
    cloudContent.value = "";
    webSearchResults.value = [];
    todos.value = [];
    todosLoading.value = false;
    streamingSuggestions.value = [];
    suggestionsStreaming.value = false;
  };

  const handleCancelGoal = () => {
    handleRegenerate();
  };

  const handleToggleTodo = (index) => {
    if (index >= 0 && index < todos.value.length) {
      todos.value[index].completed = !todos.value[index].completed;
    }
  };

  const handleSuggestionsStreamUpdate = (payload = {}) => {
    const { suggestions = [], loading = false } = payload;
    streamingSuggestions.value = Array.isArray(suggestions) ? [...suggestions] : [];
    suggestionsStreaming.value = !!loading;
  };

  return {
    currentTask,
    submittedTask,
    isProcessing,
    nanoContent,
    nanoStatus,
    cloudContent,
    cloudStatus,
    webSearchResults,
    todos,
    todosLoading,
    streamingSuggestions,
    suggestionsStreaming,
    showLlmBoxes,

    handleSuggestionSelect,
    toggleLlmBoxes,
    handleTaskSubmit,
    handleRegenerate,
    handleCancelGoal,
    handleToggleTodo,
    handleSuggestionsStreamUpdate,
  };
}
