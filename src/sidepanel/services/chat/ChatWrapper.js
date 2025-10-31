import logger from "../../utils/logger.js";

const isRef = (candidate) => candidate && typeof candidate === "object" && "value" in candidate;

const getStatusValue = (status) => {
  if (!status) return undefined;
  return isRef(status) ? status.value : status;
};

const setStatusValue = (status, value) => {
  if (!status) return;
  if (isRef(status)) {
    status.value = value;
    return;
  }
  if (typeof status === "object" && "current" in status) {
    status.current = value;
  }
};

class ChatWrapper {
  constructor({ geminiService, nanoService, chatRepository, nanoStatus, cloudStatus } = {}) {
    this.geminiService = geminiService;
    this.nanoService = nanoService;
    this.chatRepository = chatRepository;
    this.nanoStatus = nanoStatus;
    this.cloudStatus = cloudStatus;
  }

  async *stream({
    conversationId = null,
    system = "",
    messages = null,
    allowFallback = true,
    preferLocal = true,
    webSearch = false,
    jsonSchema = null,
  }) {
    const history = await this.normalizeMessages(conversationId, messages);

    const canUseNano = await this.shouldUseNano(preferLocal);
    const canUseCloud = this.shouldUseCloud();

    if (!canUseNano && !canUseCloud) {
      yield { ok: false, error: "Chat services are disabled." };
      return;
    }

    try {
      if (canUseNano) {
        const nanoResult = await this.runNano({ stream: true, system, history, jsonSchema });

        if (nanoResult?.ok && nanoResult.stream) {
          let fullText = "";

          try {
            for await (const chunk of nanoResult.stream) {
              fullText += chunk;
              yield { ok: true, chunk, text: fullText };
            }

            let parsedData = null;
            if (jsonSchema && nanoResult.hasJsonSchema) {
              const sanitizedText = this.stripMarkdownCodeFences(fullText);
              fullText = sanitizedText;

              if (this.isLikelyJsonPayload(sanitizedText)) {
                try {
                  parsedData = JSON.parse(sanitizedText);
                } catch (e) {
                  logger.warn("Failed to parse streaming JSON response:", e);
                }
              }
            }

            await this.saveToConversation(conversationId, history, fullText);
            yield { ok: true, text: fullText, data: parsedData, done: true };
          } finally {
            if (nanoResult.cleanup) {
              try {
                await nanoResult.cleanup();
              } catch (cleanupError) {
                logger.warn("Failed to clean up Nano session:", cleanupError);
              }
            }
          }

          return;
        }

        if (nanoResult && !nanoResult.ok && !allowFallback) {
          yield nanoResult;
          return;
        }
      }

      if (!canUseCloud) {
        yield { ok: false, error: "Cloud chat is disabled." };
        return;
      }

      const cloudResult = await this.runCloud({ stream: true, system, history, webSearch, jsonSchema });

      if (cloudResult?.ok && cloudResult.stream) {
        let fullText = "";
        for await (const chunk of cloudResult.stream) {
          fullText += chunk;
          yield { ok: true, chunk, text: fullText };
        }

        let parsedData = null;
        if (jsonSchema && cloudResult.hasJsonSchema) {
          const sanitizedText = this.stripMarkdownCodeFences(fullText);
          fullText = sanitizedText;

          if (this.isLikelyJsonPayload(sanitizedText)) {
            try {
              parsedData = JSON.parse(sanitizedText);
            } catch (e) {
              logger.warn("Failed to parse streaming JSON response:", e);
            }
          }
        }

        await this.saveToConversation(conversationId, history, fullText);
        yield { ok: true, text: fullText, data: parsedData, done: true };
        return;
      }

      yield cloudResult || { ok: false, error: "Cloud chat unavailable." };
    } catch (error) {
      logger.error("Chat execution failed:", error);
      yield { ok: false, error: error.message };
    }
  }

  async create({
    conversationId = null,
    system = "",
    messages = null,
    allowFallback = true,
    preferLocal = true,
    webSearch = false,
    jsonSchema = null,
  }) {
    return this.execute({
      conversationId,
      system,
      messages,
      allowFallback,
      preferLocal,
      webSearch,
      jsonSchema,
      stream: false,
    });
  }

  async execute({ conversationId, system, messages, allowFallback, preferLocal, webSearch, jsonSchema, stream }) {
    const history = await this.normalizeMessages(conversationId, messages);

    const canUseNano = await this.shouldUseNano(preferLocal);
    const canUseCloud = this.shouldUseCloud();

    if (!canUseNano && !canUseCloud) {
      return { ok: false, error: "Chat services are disabled." };
    }

    try {
      if (canUseNano) {
        const nanoResult = await this.runNano({ stream, system, history, jsonSchema });
        if (nanoResult?.ok) {
          await this.saveToConversation(conversationId, history, nanoResult.text);
          return nanoResult;
        }
        if (nanoResult && !nanoResult.ok && !allowFallback) {
          return nanoResult;
        }
      }

      if (!canUseCloud) {
        return { ok: false, error: "Cloud chat is disabled." };
      }

      const cloudResult = await this.runCloud({ stream, system, history, webSearch, jsonSchema });
      if (cloudResult?.ok) {
        await this.saveToConversation(conversationId, history, cloudResult.text);
      }
      return cloudResult || { ok: false, error: "Cloud chat unavailable." };
    } catch (error) {
      logger.error("Chat execution failed:", error);
      return { ok: false, error: error.message };
    }
  }

  async normalizeMessages(conversationId, messages) {
    if (typeof messages === "string") {
      return [{ role: "user", content: messages }];
    }

    if (Array.isArray(messages)) {
      return messages;
    }

    if (!conversationId || !this.chatRepository?.getConversation) {
      return [];
    }

    try {
      const conversation = await this.chatRepository.getConversation(conversationId);
      return conversation?.messages || [];
    } catch (error) {
      logger.warn("Failed to load conversation history:", error);
      return [];
    }
  }

  async saveToConversation(conversationId, messages, response) {
    if (!conversationId || !this.chatRepository?.addMessage) return;

    try {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg?.role === "user") {
        await this.chatRepository.addMessage(conversationId, lastMsg);
      }

      await this.chatRepository.addMessage(conversationId, {
        role: "assistant",
        content: response,
      });
    } catch (error) {
      logger.warn("Failed to save chat:", error);
    }
  }

  async runNano({ stream, system, history, jsonSchema = null }) {
    const restoreStatus = this.markProcessing(this.nanoStatus);
    let cleanupOnReturn = true;

    try {
      // Create session before each call
      logger.debug("Creating Nano session for call...");
      const sessionCreated = await this.nanoService.createSession({
        responseConstraint: jsonSchema || undefined,
      });

      if (!sessionCreated) {
        logger.warn("Failed to create Nano session");
        return { ok: false, error: "Failed to create Nano session" };
      }

      const promptInput = this.buildNanoPrompt(system, history);

      if (jsonSchema && !stream) {
        const data = await this.nanoService.promptJSON(promptInput, jsonSchema);

        if (!data) {
          return { ok: false, error: "Nano JSON prompt did not return a result." };
        }

        return {
          ok: true,
          text: JSON.stringify(data),
          data,
        };
      }

      if (stream) {
        const streamResult = await this.nanoService.promptStreaming(promptInput);

        if (!streamResult?.stream) {
          return { ok: false, error: "Nano streaming did not return a stream." };
        }

        cleanupOnReturn = false;

        // Return stream with cleanup function to be called after consumption
        return {
          ok: true,
          stream: streamResult.stream,
          hasJsonSchema: Boolean(jsonSchema),
          cleanup: async () => {
            await this.nanoService.destroySession();
            logger.debug("Nano session destroyed");
            restoreStatus();
          },
        };
      } else {
        const text = await this.nanoService.prompt(promptInput);

        if (!text) {
          return { ok: false, error: "Nano prompt did not return a result." };
        }

        return { ok: true, text };
      }
    } catch (error) {
      logger.warn("Nano provider failed:", error);
      return { ok: false, error: error.message };
    } finally {
      if (cleanupOnReturn) {
        await this.nanoService.destroySession();
        logger.debug("Nano session destroyed");
        restoreStatus();
      }
    }
  }

  buildNanoPrompt(system, history) {
    const messages = [];

    if (system) {
      messages.push({ role: "system", content: system });
    }

    if (Array.isArray(history)) {
      messages.push(...history);
    }

    return messages.length > 0 ? messages : "";
  }

  async runCloud({ stream, system, history, webSearch, jsonSchema = null }) {
    const restoreStatus = this.markProcessing(this.cloudStatus);

    try {
      logger.debug("ChatWrapper.runCloud: calling GeminiService", {
        stream,
        historyLength: history?.length || 0,
        webSearch,
        hasJsonSchema: Boolean(jsonSchema),
      });

      const result = stream
        ? await this.geminiService.streamChat({ system, messages: history, webSearch, jsonSchema })
        : await this.geminiService.sendChat({ system, messages: history, webSearch, jsonSchema });

      if (!result) {
        return { ok: false, error: "Cloud chat did not return a result." };
      }

      logger.debug("ChatWrapper.runCloud: result received", { ok: result.ok });

      return result;
    } catch (error) {
      logger.warn("Cloud provider failed:", error);
      return { ok: false, error: error.message };
    } finally {
      restoreStatus();
    }
  }

  async shouldUseNano(preferLocal) {
    logger.debug("shouldUseNano called:", { preferLocal });

    if (!preferLocal) {
      logger.debug("shouldUseNano: preferLocal is false, skipping nano");
      return false;
    }

    if (!this.nanoService) {
      logger.debug("shouldUseNano: nanoService not available");
      return false;
    }

    const nanoStatusValue = getStatusValue(this.nanoStatus);
    const isActive = this.statusIsActive(this.nanoStatus);
    logger.debug("shouldUseNano: status check", { nanoStatusValue, isActive });

    if (!isActive) {
      logger.debug("shouldUseNano: nano status is not active");
      return false;
    }

    const hasPromptMethods = Boolean(
      typeof this.nanoService.prompt === "function" || typeof this.nanoService.promptStreaming === "function"
    );

    logger.debug("shouldUseNano: checking actual nano methods", {
      hasPrompt: typeof this.nanoService.prompt === "function",
      hasPromptStreaming: typeof this.nanoService.promptStreaming === "function",
      hasPromptMethods,
    });

    return hasPromptMethods;
  }

  shouldUseCloud() {
    logger.debug("shouldUseCloud called");

    if (!this.geminiService) {
      logger.debug("shouldUseCloud: geminiService not available");
      return false;
    }

    const cloudStatusValue = getStatusValue(this.cloudStatus);
    const isActive = this.statusIsActive(this.cloudStatus);
    logger.debug("shouldUseCloud: status check", { cloudStatusValue, isActive });

    if (!isActive) {
      logger.debug("shouldUseCloud: cloud status is not active");
      return false;
    }

    const hasChatMethods = Boolean(
      typeof this.geminiService.sendChat === "function" && typeof this.geminiService.streamChat === "function"
    );

    logger.debug("shouldUseCloud: checking gemini methods", {
      hasSendChat: typeof this.geminiService.sendChat === "function",
      hasStreamChat: typeof this.geminiService.streamChat === "function",
      hasChatMethods,
    });

    return hasChatMethods;
  }

  stripMarkdownCodeFences(text) {
    if (!text) return text;

    let trimmed = text.trim();

    if (trimmed.startsWith("```")) {
      const firstNewline = trimmed.indexOf("\n");
      if (firstNewline !== -1) {
        trimmed = trimmed.slice(firstNewline + 1);
      } else {
        return "";
      }
    }

    if (trimmed.startsWith("json")) {
      const newlineIndex = trimmed.indexOf("\n");
      if (newlineIndex !== -1) {
        trimmed = trimmed.slice(newlineIndex + 1);
      } else {
        return "";
      }
    }

    if (trimmed.endsWith("```")) {
      trimmed = trimmed.slice(0, -3).trimEnd();
    }

    return trimmed.trim();
  }

  isLikelyJsonPayload(text) {
    if (!text) return false;
    const trimmed = text.trim();
    return trimmed.startsWith("{") || trimmed.startsWith("[");
  }

  statusIsActive(status) {
    return getStatusValue(status) === "active";
  }

  markProcessing(status) {
    const previous = getStatusValue(status);
    if (previous !== "active") {
      return () => {};
    }

    setStatusValue(status, "processing");

    return () => {
      setStatusValue(status, previous);
    };
  }
}

export default ChatWrapper;
