import { ref } from "vue";
import logger from "../utils/logger.js";
import promptService from "../services/PromptService.js";
import { useDomAnalysis } from "../agents/useDomAnalysis.js";
import { useElementLocator } from "../agents/useElementLocator.js";
import { useTodoInteraction } from "../agents/useTodoInteraction.js";
import { useCompletion } from "../agents/useCompletion.js";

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
  const goalActive = ref(false);
  const pageContextRef = ref("");

  const agentActivity = ref({
    stepIndex: null,
    stepText: "",
    domAnalysisStatus: "idle",
    elementLocatorStatus: "idle",
    domAnalysisResult: "",
    elementLocatorResult: "",
  });

  const domAnalysis = useDomAnalysis(props.chat);
  const elementLocator = useElementLocator(props.chat);
  const todoInteraction = useTodoInteraction(domAnalysis, elementLocator);
  const completion = useCompletion(props.chat, domAnalysis.parseJsonSafely);

  const resetDomContext = () => {
    domAnalysis.resetDomContext();
    completion.resetCompletion();
  };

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
    goalActive.value = true;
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
    resetDomContext();

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab) {
        throw new Error("No active tab found");
      }

      logger.debug("Starting nano vision analysis");
      const visionResult = await props.vision.captureAndAnalyze(tab.id);

      const pageContextString = props.vision.buildPageContext(props.currentUrl, props.language, visionResult.summary);
      pageContextRef.value = pageContextString;

      nanoContent.value = `Vision Analysis:\n${visionResult.summary}\n\nAnonymized Context:\n${pageContextString}`;
      nanoStatus.value = "completed";

      logger.debug("Starting cloud web search");

      const searchPrompt = `User goal: ${task}

${pageContextString}

Please search the web for relevant information to help accomplish this goal.`;

      const searchStream = props.chat.stream({
        system: promptService.getPrompt("goal_web_research_agent") ?? "You are a helpful research assistant",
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

${pageContextString}

Research findings:
${searchResults}

Create 3-5 actionable steps as a todo list. Each todo should start with completed: false.`;

          const todoStream = props.chat.stream({
            system:
              promptService.getPrompt("todo_structuring_agent") ??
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
                todos.value = todoChunk.data.todos.map((todo, index) => ({
                  ...todo,
                  state: index === 0 ? "loading" : "locked",
                  agentResults: null,
                }));
                todosLoading.value = false;
                domAnalysis.resetDomContext();
                await domAnalysis.ensureDomSummary();

                if (todos.value.length > 0) {
                  launchAgentsForStep(0);
                }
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
    goalActive.value = false;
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
    pageContextRef.value = "";
    agentActivity.value = {
      stepIndex: null,
      stepText: "",
      domAnalysisStatus: "idle",
      elementLocatorStatus: "idle",
      domAnalysisResult: "",
      elementLocatorResult: "",
    };
    resetDomContext();
    todoInteraction.clearHighlights();
  };

  const handleCancelGoal = () => {
    handleRegenerate();
  };

  const launchAgentsForStep = async (index) => {
    const todo = todos.value[index];
    if (!todo || todo.state !== "loading") {
      return;
    }

    logger.debug(`Launching agents for step ${index}: ${todo.text}`);

    agentActivity.value = {
      stepIndex: index,
      stepText: todo.text,
      domAnalysisStatus: "processing",
      elementLocatorStatus: "processing",
      domAnalysisResult: "",
      elementLocatorResult: "",
    };

    try {
      const domAnalysisResult = await domAnalysis.getDomAnalysisForIndex(
        index,
        todo.text,
        submittedTask.value,
        pageContextRef.value
      );

      if (domAnalysisResult?.match) {
        agentActivity.value.domAnalysisStatus = "completed";
        agentActivity.value.domAnalysisResult = `Found: ${
          domAnalysisResult.match.selector || "element"
        } (confidence: ${(domAnalysisResult.match.confidence * 100).toFixed(0)}%)`;
      } else {
        agentActivity.value.domAnalysisStatus = "completed";
        agentActivity.value.domAnalysisResult = "No match found";
      }

      let elementLocatorResult = null;
      if (domAnalysisResult?.match) {
        const targetPayload = domAnalysis.combineTargetPayload(domAnalysisResult.match);
        if (targetPayload) {
          elementLocatorResult = await elementLocator.locateElementAndGetGrid(targetPayload);

          if (elementLocatorResult?.gridCell) {
            agentActivity.value.elementLocatorStatus = "completed";
            agentActivity.value.elementLocatorResult = `Grid position: Row ${elementLocatorResult.gridCell.row}, Column ${elementLocatorResult.gridCell.column}`;
          } else {
            agentActivity.value.elementLocatorStatus = "completed";
            agentActivity.value.elementLocatorResult = "Could not determine grid position";
          }
        } else {
          agentActivity.value.elementLocatorStatus = "error";
          agentActivity.value.elementLocatorResult = "Invalid target payload";
        }
      } else {
        agentActivity.value.elementLocatorStatus = "error";
        agentActivity.value.elementLocatorResult = "No DOM match to locate";
      }

      todos.value[index].agentResults = {
        domAnalysis: domAnalysisResult,
        elementLocator: elementLocatorResult,
      };

      todos.value[index].state = "ready";

      logger.debug(`Agents completed for step ${index}`, todos.value[index].agentResults);
    } catch (error) {
      logger.error(`Error launching agents for step ${index}:`, error);
      agentActivity.value.domAnalysisStatus = "error";
      agentActivity.value.elementLocatorStatus = "error";
      agentActivity.value.domAnalysisResult = error.message;
      agentActivity.value.elementLocatorResult = error.message;

      todos.value[index].state = "ready";
    }
  };

  const handleToggleTodo = async (index) => {
    const todo = todos.value[index];
    if (!todo) return;

    if (todo.state === "locked" || todo.state === "loading") {
      logger.debug(`Cannot toggle todo ${index}: state is ${todo.state}`);
      return;
    }

    await todoInteraction.handleToggleTodo(index, todos.value, submittedTask.value, pageContextRef.value);

    todos.value[index].state = "completed";

    await completion.handleCompletionState(todos.value, submittedTask.value, pageContextRef.value);

    const nextIndex = index + 1;
    if (nextIndex < todos.value.length && todos.value[nextIndex].state === "locked") {
      todos.value[nextIndex].state = "loading";

      launchAgentsForStep(nextIndex);
    }
  };

  const handleTodoHover = async (index) => {
    const todo = todos.value[index];
    if (!todo) return;

    if (todo.state !== "ready" && todo.state !== "completed") {
      return;
    }

    if (todo.agentResults?.domAnalysis?.match) {
      const match = todo.agentResults.domAnalysis.match;
      const targetPayload = domAnalysis.combineTargetPayload(match);

      if (targetPayload) {
        await todoInteraction.highlightMatch(match, "HALO_GREEN");

        if (todo.agentResults.elementLocator?.gridCell) {
          await elementLocator.moveMascotToGridCell(todo.agentResults.elementLocator.gridCell, { animate: true });
        } else {
          const { gridCell } = await elementLocator.locateElementAndGetGrid(targetPayload);
          if (gridCell) {
            await elementLocator.moveMascotToGridCell(gridCell, { animate: true });
          }
        }
      }
    } else {
      await todoInteraction.handleTodoHover(index, todo.text, submittedTask.value, pageContextRef.value);
    }
  };

  const handleTodoLeave = (index) => {
    todoInteraction.handleTodoLeave(index);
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
    completionResponse: completion.completionResponse,
    streamingSuggestions,
    suggestionsStreaming,
    showLlmBoxes,
    goalActive,
    agentActivity,

    handleSuggestionSelect,
    toggleLlmBoxes,
    handleTaskSubmit,
    handleRegenerate,
    handleCancelGoal,
    handleToggleTodo,
    handleTodoHover,
    handleTodoLeave,
    handleSuggestionsStreamUpdate,
  };
}
