import { GoogleGenAI } from "@google/genai";
import logger from "../utils/logger.js";

class GeminiService {
  constructor() {
    this.requiredModel = "models/gemini-2.5-flash";
    this.apiKey = null;
    this.client = null;
  }

  setApiKey(apiKey) {
    this.apiKey = apiKey;
    this.client = apiKey ? new GoogleGenAI({ apiKey }) : null;
  }

  async validateApiKey(apiKey) {
    if (!apiKey || !apiKey.trim()) {
      logger.warn("Empty API key provided");
      return false;
    }

    try {
      const genAI = new GoogleGenAI({ apiKey });
      const response = await genAI.models.list();

      if (!response || !response.pageInternal) {
        logger.error("Invalid response structure from Gemini API");
        return false;
      }

      const modelExists = response.pageInternal.some((model) => model.name === this.requiredModel);

      if (modelExists) {
        logger.debug(`API key validated successfully, ${this.requiredModel} found`);
      } else {
        logger.warn(`${this.requiredModel} not found in available models`);
      }

      return modelExists;
    } catch (error) {
      logger.error("API key validation failed:", error);
      return false;
    }
  }

  async listModels(apiKey) {
    if (!apiKey || !apiKey.trim()) {
      logger.warn("Empty API key provided");
      return null;
    }

    try {
      const genAI = new GoogleGenAI({ apiKey });
      const response = await genAI.models.list();
      return response?.pageInternal || [];
    } catch (error) {
      logger.error("Failed to list models:", error);
      return null;
    }
  }

  buildContents(system, messages) {
    const contents = [];

    if (system) {
      contents.push({
        role: "user",
        parts: [{ text: `System: ${system}` }],
      });
    }

    if (Array.isArray(messages)) {
      for (const msg of messages) {
        const parts = [];

        if (typeof msg.content === "string") {
          parts.push({ text: msg.content });
        } else if (Array.isArray(msg.content)) {
          for (const part of msg.content) {
            if (part.type === "text") {
              parts.push({ text: part.value || part.text });
            } else if (part.type === "image") {
              parts.push({ inlineData: part.value || part.data });
            }
          }
        }

        contents.push({
          role: msg.role === "assistant" ? "model" : "user",
          parts,
        });
      }
    }

    return contents;
  }

  buildRequestOptions(webSearch = false, jsonSchema = null) {
    const generationConfig = {};

    if (jsonSchema) {
      generationConfig.responseMimeType = "application/json";
      generationConfig.responseSchema = jsonSchema;
    }

    const tools = webSearch ? [{ googleSearch: {} }] : undefined;

    return {
      tools,
      generationConfig: Object.keys(generationConfig).length > 0 ? generationConfig : undefined,
    };
  }

  async sendChat({ system = "", messages = [], webSearch = false, jsonSchema = null }) {
    if (!this.client) {
      return { ok: false, error: "No API key configured" };
    }

    try {
      const contents = this.buildContents(system, messages);
      const { tools, generationConfig } = this.buildRequestOptions(webSearch, jsonSchema);

      logger.debug("calling API", {
        model: this.requiredModel,
        contentCount: contents.length,
        webSearch,
        hasJsonSchema: Boolean(jsonSchema),
        hasTools: Boolean(tools),
      });

      const response = await this.client.models.generateContent({
        model: this.requiredModel,
        contents,
        ...(tools ? { tools } : {}),
        ...(generationConfig ? { generationConfig } : {}),
      });

      if (!response?.text) {
        logger.warn("No text in response");
        return { ok: false, error: "No response text received" };
      }

      logger.debug("success", {
        textLength: response.text.length,
      });

      let parsedData = null;
      if (jsonSchema) {
        try {
          parsedData = JSON.parse(response.text);
        } catch (parseError) {
          return { ok: false, error: "Failed to parse JSON response" };
        }
      }

      return {
        ok: true,
        text: response.text,
        data: parsedData,
        metadata: response.candidates?.[0]?.groundingMetadata || null,
      };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  async streamChat({ system = "", messages = [], webSearch = false, jsonSchema = null }) {
    if (!this.client) {
      return { ok: false, error: "No API key configured" };
    }

    try {
      const contents = this.buildContents(system, messages);
      const { tools, generationConfig } = this.buildRequestOptions(webSearch, jsonSchema);

      logger.debug("Calling API", {
        model: this.requiredModel,
        contentCount: contents.length,
        webSearch,
        hasJsonSchema: Boolean(jsonSchema),
        hasTools: Boolean(tools),
      });

      const response = await this.client.models.generateContentStream({
        model: this.requiredModel,
        contents,
        ...(tools ? { tools } : {}),
        ...(generationConfig ? { generationConfig } : {}),
      });

      const streamGenerator = async function* () {
        for await (const chunk of response) {
          if (chunk.text) {
            yield chunk.text;
          }
        }
      };

      return {
        ok: true,
        stream: streamGenerator(),
        hasJsonSchema: Boolean(jsonSchema),
      };
    } catch (error) {
      logger.error(error);
      return { ok: false, error: error.message };
    }
  }
}

export default new GeminiService();
