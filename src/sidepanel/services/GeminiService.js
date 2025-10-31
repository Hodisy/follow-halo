import { GoogleGenAI } from "@google/genai";
import logger from "../utils/logger.js";

class GeminiService {
  constructor() {
    this.requiredModel = "models/gemini-2.5-flash";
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
}

export default new GeminiService();
