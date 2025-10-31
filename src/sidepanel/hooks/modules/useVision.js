import visionService from "../../services/VisionService.js";
import promptService from "../../services/PromptService.js";
import logger from "../../utils/logger.js";

const VISION_PROMPT_NAME = "vision-analyzer";

export const useVision = (chat) => {
  const captureAndAnalyze = async (tabId) => {
    try {
      const response = await chrome.tabs.sendMessage(tabId, {
        type: "CAPTURE_SCREENSHOT",
      });

      if (!response || !response.annotated) {
        throw new Error("Failed to capture screenshot");
      }

      const summary = await generateSummary(response.annotated);

      return {
        original: response.original,
        annotated: response.annotated,
        summary,
      };
    } catch (error) {
      logger.error("Vision capture and analyze error:", error);
      throw error;
    }
  };

  const generateSummary = async (screenshotDataUrl) => {
    try {
      const systemPrompt = promptService.getPrompt(VISION_PROMPT_NAME) ?? "You are a privacy-focused vision analyzer";

      const result = await chat.create({
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this webpage screenshot and provide an anonymized description of the layout and UI structure.",
              },
              {
                type: "image_url",
                image_url: {
                  url: screenshotDataUrl,
                },
              },
            ],
          },
        ],
        preferLocal: true,
        allowFallback: false,
        webSearch: false,
        jsonSchema: null,
      });

      if (result.ok && result.text) {
        return result.text.trim();
      }

      logger.warn("Vision summary generation failed, using placeholder");
      return "Page with various UI elements and content";
    } catch (error) {
      logger.error("Error generating vision summary:", error);
      return "Page with various UI elements and content";
    }
  };

  const buildPageContext = (url, language, screenshotSummary) => {
    return visionService.buildPageContext(url, language, screenshotSummary);
  };

  const anonymizeUrl = (url) => {
    return visionService.anonymizeUrl(url);
  };

  return {
    captureAndAnalyze,
    generateSummary,
    buildPageContext,
    anonymizeUrl,
  };
};
