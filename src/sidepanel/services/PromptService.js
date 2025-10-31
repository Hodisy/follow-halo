import logger from "../utils/logger.js";

const promptModules = import.meta.glob("/prompts/*.md", {
  eager: true,
  import: "default",
  query: "?raw",
});

class PromptService {
  constructor(rawModules) {
    this.prompts = this.normalize(rawModules);
  }

  normalize(rawModules) {
    const normalized = Object.create(null);

    for (const [path, content] of Object.entries(rawModules)) {
      const fileName = path.split("/").pop();
      if (!fileName) {
        continue;
      }

      const key = fileName.replace(/\.md$/i, "").toLowerCase();
      normalized[key] = typeof content === "string" ? content.trim() : "";
    }

    return normalized;
  }

  getPrompt(name) {
    if (!name) {
      logger.warn("PromptService called without a name");
      return null;
    }

    const key = name.toLowerCase();
    const prompt = this.prompts[key];

    if (!prompt) {
      logger.warn(`Prompt "${name}" not found in prompts directory`);
      return null;
    }

    return prompt;
  }
}

export default new PromptService(promptModules);
