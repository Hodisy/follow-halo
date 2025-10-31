import logger from "../utils/logger.js";

/**
 * NanoService — Prompt API (Chrome Canary, October 2025)
 *
 * Latest version of the "Built-in AI" APIs
 * - Handles model installation, session creation, text & multimodal prompts
 * - Supports JSON Schema, streaming, append, clone, destroy, and usage tracking
 * - Requires a user activation (click, keypress, etc.) before model installation or creation
 */

class NanoService {
  constructor() {
    this.session = null;
    this.abortController = null;
  }

  /* ================ Availability / Installation ================ */

  /** Check if the Chrome AI API is available */
  isApiAvailable() {
    const globalScope = typeof window !== "undefined" ? window : self;
    console.log("globalScope", globalScope);
    console.log("globalScope.LanguageModel", globalScope?.LanguageModel);
    console.log("LanguageModel", LanguageModel);
    return "LanguageModel" in globalScope;
  }

  /** Check whether the model is available on the device */
  async getAvailability() {
    try {
      if (!this.isApiAvailable()) {
        logger.warn("Chrome AI API not available. Enable chrome://flags/#prompt-api-for-gemini-nano");
        return "unavailable";
      }

      // 'available' | 'downloadable' | 'downloading' | 'unavailable'
      const availability = await LanguageModel.availability();
      logger.debug(`LanguageModel is ${availability}.`);
      return availability;
    } catch (err) {
      logger.warn("LanguageModel.availability() failed:", err);
      return "unavailable";
    }
  }

  /** Retrieve model parameters (default and max values for topK, temperature, etc.) */
  async getParams() {
    try {
      if (!this.isApiAvailable()) {
        logger.warn("Chrome AI API not available");
        return {};
      }

      const params = await LanguageModel.params();
      return params;
    } catch (err) {
      logger.error("LanguageModel.params() failed:", err);
      return {};
    }
  }

  /**
   * Install the model if required
   * Must be called during a user activation event (click, keypress, etc.)
   */
  async installModel(options = {}, onProgress) {
    try {
      if (!this.isApiAvailable()) {
        logger.warn("Chrome AI API not available");
        return false;
      }

      if (!navigator.userActivation?.isActive) {
        logger.warn("User activation required to install the model.");
        return false;
      }

      logger.debug("Installing Gemini Nano model…");
      await LanguageModel.create({
        ...options,
        monitor(m) {
          if (onProgress) {
            m.addEventListener("downloadprogress", (e) => {
              const progress = e.total ? e.loaded / e.total : undefined;
              onProgress({ loaded: e.loaded, total: e.total, progress });
            });
          }
        },
      });
      logger.debug("Model installation complete.");
      return true;
    } catch (err) {
      logger.error("LanguageModel.install() failed:", err);
      return false;
    }
  }

  /**
   * Check if Gemini Nano is available for basic use
   * Returns a structured object with availability status and details
   */
  async isBasicAvailable() {
    try {
      const status = await this.getAvailability();

      switch (status) {
        case "available":
          return {
            available: true,
            status: "available",
            requiresDownload: false,
            error: null,
          };

        case "downloadable":
          return {
            available: true,
            status: "downloadable",
            requiresDownload: true,
            error: null,
          };

        case "downloading":
          return {
            available: true,
            status: "downloading",
            requiresDownload: true,
            error: null,
          };

        case "unavailable":
          return {
            available: false,
            status: "unavailable",
            requiresDownload: false,
            error: "Gemini Nano is not supported on this device. Your device may lack sufficient power or storage.",
          };

        default:
          return {
            available: false,
            status: status || "unknown",
            requiresDownload: false,
            error: `Unexpected availability status: ${status}. Please enable chrome://flags/#prompt-api-for-gemini-nano`,
          };
      }
    } catch (err) {
      logger.error("isBasicAvailable() failed:", err);
      return {
        available: false,
        status: "error",
        requiresDownload: false,
        error: err.message || "Failed to check Nano availability",
      };
    }
  }

  /**
   * Ensure the model is ready to use
   * Checks availability, installs if needed, and then creates a session
   */
  async ensureReady(options = {}, onProgress) {
    const status = await this.getAvailability();

    if (status === "unavailable") {
      logger.warn("Model unavailable on this device.");
      return false;
    }

    if (status === "downloadable" || status === "downloading") {
      const installed = await this.installModel(options, onProgress);
      if (!installed) return false;
    }

    return await this.createSession(options);
  }

  /* ================ Session Lifecycle ================ */

  /** Create a session with the desired options (topK, temperature, multimodal, etc.) */
  async createSession(options = {}) {
    try {
      if (!this.isApiAvailable()) {
        logger.warn("Chrome AI API not available");
        return false;
      }

      this.abortController = new AbortController();

      // Set default output language if not provided
      const sessionOptions = {
        ...options,
        signal: this.abortController.signal,
      };

      // Add default output language if not specified to avoid warnings
      if (!sessionOptions.outputLanguage) {
        sessionOptions.outputLanguage = "en";
      }

      this.session = await LanguageModel.create(sessionOptions);
      logger.debug("LanguageModel session created.");
      return true;
    } catch (err) {
      logger.error("LanguageModel.create() failed:", err);
      this.session = null;
      return false;
    }
  }

  /** Clone the current session (resets context but keeps initial prompt) */
  async cloneSession() {
    if (!this.session?.clone) return null;
    try {
      const controller = new AbortController();
      const cloned = await this.session.clone({ signal: controller.signal });
      return cloned;
    } catch (err) {
      logger.error("cloneSession failed:", err);
      return null;
    }
  }

  /** Destroy the current session and release resources */
  async destroySession() {
    try {
      await this.session?.destroy?.();
      this.session = null;
      this.abortController?.abort();
      logger.debug("Session destroyed.");
    } catch (err) {
      logger.error("destroySession failed:", err);
    }
  }

  /* ================ Prompt & Multimodal ================ */

  /**
   * Send a text or structured prompt
   * @param {string|Array} input - Plain text or an array of {role, content}
   * @param {object} [options] - e.g. { responseConstraint, omitResponseConstraintInput, signal }
   */
  async prompt(input, options = {}) {
    if (!this.session) {
      logger.warn("No active session. Call ensureReady() first.");
      return null;
    }
    try {
      const res = await this.session.prompt(input, options);
      return res;
    } catch (err) {
      if (err?.name !== "AbortError") logger.error("prompt failed:", err);
      return null;
    }
  }

  /** Stream a long prompt response. Returns helper methods to iterate or accumulate the stream */
  async promptStreaming(input, options = {}) {
    if (!this.session) {
      logger.warn("No active session.");
      return null;
    }
    try {
      const stream = this.session.promptStreaming(input, options);
      return {
        async forEach(onChunk) {
          for await (const chunk of stream) onChunk?.(chunk);
        },
        async toString() {
          let last = "";
          for await (const chunk of stream) last = chunk;
          return last;
        },
      };
    } catch (err) {
      logger.error("promptStreaming failed:", err);
      return null;
    }
  }

  /** Append additional context to the active session */
  async append(messages) {
    if (!this.session?.append) return false;
    try {
      await this.session.append(messages);
      logger.debug("Context appended.");
      return true;
    } catch (err) {
      logger.error("append() failed:", err);
      return false;
    }
  }

  /**
   * Send a multimodal prompt (text + image and/or audio)
   * @param {string} text
   * @param {{ image?: File|Blob, audio?: Blob, notes?: string }} media
   */
  async multimodalPrompt(text, media = {}) {
    const expectedInputs = [];
    if (media.image) expectedInputs.push({ type: "image" });
    if (media.audio) expectedInputs.push({ type: "audio" });

    const ok = await this.ensureReady({
      expectedInputs: expectedInputs.length ? expectedInputs : [{ type: "text" }],
      expectedOutputs: [{ type: "text" }],
    });
    if (!ok) return null;

    const content = [];
    if (text) content.push({ type: "text", value: text });
    if (media.notes) content.push({ type: "text", value: `Notes: ${media.notes}` });
    if (media.image) content.push({ type: "image", value: media.image });
    if (media.audio) content.push({ type: "audio", value: media.audio });

    const messages = [{ role: "user", content }];
    return await this.prompt(messages);
  }

  /* ================ Structured Output / Usage ================ */

  /** Prompt the model with a JSON Schema and automatically parse the result */
  async promptJSON(promptText, schema) {
    const raw = await this.prompt(promptText, {
      responseConstraint: schema,
      omitResponseConstraintInput: true,
    });
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      logger.error("Failed to parse JSON response:", e);
      return null;
    }
  }

  /** Return the session’s usage (input tokens used vs total quota) */
  getUsage() {
    if (!this.session) return null;
    const { inputUsage, inputQuota } = this.session;
    return { inputUsage, inputQuota };
  }

  /** Measure the estimated input usage of a prompt before execution */
  async measureInputUsage(input, schema) {
    if (!this.session?.measureInputUsage) return null;
    try {
      return await this.session.measureInputUsage(input, {
        responseConstraint: schema,
      });
    } catch (err) {
      logger.error("measureInputUsage failed:", err);
      return null;
    }
  }
}

export default new NanoService();
