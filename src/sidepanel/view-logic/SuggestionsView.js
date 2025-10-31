import { ref, watch, onMounted } from "vue";
import JsonStreamParser from "../utils/jsonStreamParser.js";
import promptService from "../services/PromptService.js";

const DEFAULT_SUGGESTIONS_SYSTEM_PROMPT = 'return {"suggestions": ["Send an Email"]}';
const SUGGESTIONS_SYSTEM_PROMPT = promptService.getPrompt("suggestions-assistant") ?? DEFAULT_SUGGESTIONS_SYSTEM_PROMPT;

export function useSuggestionsView(props, emit) {
  const isLoading = ref(true);
  const displayedSuggestions = ref([]);
  const isRegenerating = ref(false);
  const removedSuggestions = ref(new Set());
  const showRegenerateButton = ref(false);

  const FALLBACK_SUGGESTIONS = ["Guide me through a task", "Show me how to navigate", "Help me complete an action"];

  const MAX_SUGGESTIONS = 3;

  const getSuggestionsSchema = () => ({
    type: "OBJECT",
    properties: {
      suggestions: {
        type: "ARRAY",
        items: { type: "STRING" },
      },
    },
    required: ["suggestions"],
  });

  const getContextPrompt = (currentUrl) => {
    if (!currentUrl) {
      return `Generate 3 helpful, actionable task suggestions for common web browsing tasks. Make them specific, concise (max 8 words each), and practical.`;
    }

    const url = new URL(currentUrl);
    const baseUrl = url.origin;

    return `Generate 3 helpful, actionable task suggestions for a user browsing: ${baseUrl}. Make them specific, concise (max 8 words each), and relevant to common web tasks.`;
  };

  const loadSuggestions = async () => {
    if (props.hasSteps || !props.chat) return;

    isLoading.value = true;
    displayedSuggestions.value = [];
    showRegenerateButton.value = false;
    emit("stream-update", {
      suggestions: [],
      loading: true,
      isFinal: false,
    });

    try {
      const parser = new JsonStreamParser();
      const suggestionsSchema = getSuggestionsSchema();
      const contextPrompt = getContextPrompt(props.currentUrl);
      let receivedValidSuggestions = false;
      let fallbackTriggered = false;
      let jsonStarted = false;
      let jsonEnded = false;
      let skippingFenceLanguage = false;

      const applyFallback = (reason) => {
        if (fallbackTriggered) return;
        fallbackTriggered = true;
        console.warn("Suggestions fallback activated:", reason);
        displayedSuggestions.value = FALLBACK_SUGGESTIONS;
        isLoading.value = false;
        showRegenerateButton.value = true;
        emit("stream-update", {
          suggestions: FALLBACK_SUGGESTIONS,
          loading: false,
          isFinal: true,
          reason,
        });
      };

      const sanitizeChunk = (rawChunk) => {
        if (!rawChunk || jsonEnded) return "";

        let text = rawChunk;

        if (!jsonStarted) {
          if (skippingFenceLanguage) {
            const newlineIdx = text.indexOf("\n");
            if (newlineIdx === -1) {
              return "";
            }
            text = text.slice(newlineIdx + 1);
            skippingFenceLanguage = false;
          }

          const fenceIndex = text.indexOf("```");
          if (fenceIndex !== -1) {
            const afterFence = text.slice(fenceIndex + 3);
            const newlineIdx = afterFence.indexOf("\n");

            if (newlineIdx === -1) {
              skippingFenceLanguage = true;
              return "";
            }

            text = afterFence.slice(newlineIdx + 1);
          }

          const trimmedStart = text.trimStart().toLowerCase();
          if (trimmedStart.startsWith("json")) {
            const newlineIdx = text.indexOf("\n");
            if (newlineIdx === -1) {
              return "";
            }
            text = text.slice(newlineIdx + 1);
          }

          const startIndex = text.indexOf("{");
          if (startIndex === -1) {
            return "";
          }
          jsonStarted = true;
          text = text.slice(startIndex);
        }

        if (jsonStarted && !jsonEnded) {
          const fenceIndex = text.indexOf("```");
          if (fenceIndex !== -1) {
            text = text.slice(0, fenceIndex);
            jsonEnded = true;
          }
        }

        return text;
      };

      const normalizeSuggestions = (rawSuggestions) => {
        if (!Array.isArray(rawSuggestions)) return [];

        const normalized = [];
        for (const item of rawSuggestions) {
          let candidate = null;

          if (typeof item === "string") {
            candidate = item;
          } else if (item && typeof item === "object") {
            if (typeof item.task === "string" && item.task.trim()) {
              candidate = item.task;
            } else if (typeof item.description === "string" && item.description.trim()) {
              candidate = item.description;
            }
          }

          if (candidate) {
            const trimmed = candidate.trim();
            if (trimmed && !normalized.includes(trimmed)) {
              normalized.push(trimmed);
            }
          }

          if (normalized.length >= MAX_SUGGESTIONS) {
            break;
          }
        }

        return normalized;
      };

      const stream = props.chat.stream({
        system: SUGGESTIONS_SYSTEM_PROMPT,
        messages: contextPrompt,
        jsonSchema: suggestionsSchema,
        preferLocal: true,
        webSearch: false,
      });

      for await (const chunk of stream) {
        if (!chunk.ok) {
          console.error("Suggestion generation error:", chunk.error);
          applyFallback(chunk.error || "stream error");
          break;
        }

        if (chunk.chunk) {
          console.log("Chunk received:", chunk.chunk);
          const sanitized = sanitizeChunk(chunk.chunk);

          if (!sanitized) {
            continue;
          }

          let result;
          try {
            result = parser.update(sanitized);
          } catch (parseError) {
            console.warn("Suggestion stream parse error:", parseError);
            applyFallback("parse error");
            break;
          }

          const partialSuggestions = result?.partial?.suggestions;
          if (Array.isArray(partialSuggestions) && partialSuggestions.length > 0) {
            const normalized = normalizeSuggestions(partialSuggestions);
            const validSuggestions = normalized.filter((s) => s.length >= 5);
            const newSuggestions = validSuggestions.slice(0, MAX_SUGGESTIONS);

            if (newSuggestions.length > displayedSuggestions.value.length) {
              displayedSuggestions.value = newSuggestions;
              receivedValidSuggestions = true;

              if (displayedSuggestions.value.length >= MAX_SUGGESTIONS) {
                isLoading.value = false;
              }

              emit("stream-update", {
                suggestions: displayedSuggestions.value,
                loading: !jsonEnded,
                isFinal: false,
              });
            }
          }
        }

        if (chunk.done && chunk.data) {
          if (Array.isArray(chunk.data.suggestions) && chunk.data.suggestions.length > 0) {
            const normalized = normalizeSuggestions(chunk.data.suggestions);
            if (normalized.length > 0) {
              displayedSuggestions.value = normalized.slice(0, MAX_SUGGESTIONS);
              receivedValidSuggestions = true;
            }
          } else if (!receivedValidSuggestions) {
            applyFallback("invalid final payload");
            break;
          }

          if (!fallbackTriggered) {
            isLoading.value = false;
            showRegenerateButton.value = true;
            emit("stream-update", {
              suggestions: displayedSuggestions.value,
              loading: false,
              isFinal: true,
            });
          }
        }
      }

      if (!fallbackTriggered && !receivedValidSuggestions) {
        applyFallback("no suggestions received");
      }
    } catch (error) {
      console.error("Failed to load suggestions:", error);
      displayedSuggestions.value = FALLBACK_SUGGESTIONS;
      isLoading.value = false;
      showRegenerateButton.value = true;
      emit("stream-update", {
        suggestions: FALLBACK_SUGGESTIONS,
        loading: false,
        isFinal: true,
        reason: error?.message || "unexpected error",
      });
    }
  };

  const selectSuggestion = (suggestion) => {
    removedSuggestions.value.add(suggestion);

    emit("select", suggestion);

    displayedSuggestions.value = displayedSuggestions.value.filter((s) => s !== suggestion);
  };

  const regenerate = async () => {
    isRegenerating.value = true;
    removedSuggestions.value.clear();

    await loadSuggestions();

    isRegenerating.value = false;
    emit("regenerate");
  };

  watch(
    () => props.currentUrl,
    () => {
      if (!props.hasSteps && props.chat) {
        loadSuggestions();
      }
    }
  );

  watch(
    () => props.hasSteps,
    (newHasSteps, oldHasSteps) => {
      if (oldHasSteps && !newHasSteps && props.chat) {
        loadSuggestions();
      }
    }
  );

  onMounted(() => {
    if (props.chat) {
      loadSuggestions();
    }
  });

  return {
    isLoading,
    displayedSuggestions,
    isRegenerating,
    removedSuggestions,
    showRegenerateButton,
    loadSuggestions,
    selectSuggestion,
    regenerate,
  };
}
