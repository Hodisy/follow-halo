import { ref } from "vue";
import logger from "../utils/logger.js";
import promptService from "../services/PromptService.js";
import { sendContentMessage } from "../utils/contentMessaging.js";

export function useDomAnalysis(chat) {
  const domSummary = ref(null);
  const domAnalysisCache = new Map();
  let domSummaryPromise = null;

  const locatorToSelector = (locator) => {
    if (!locator || typeof locator !== "object") {
      return null;
    }
    if (locator.type === "id" && locator.value) {
      return `#${locator.value}`;
    }
    if (locator.type === "attribute" && locator.name && locator.value) {
      return `[${locator.name}="${locator.value}"]`;
    }
    if (locator.type === "css" && locator.value) {
      return locator.value;
    }
    return null;
  };

  const locatorsEqual = (a, b) => {
    if (!a || !b) return false;
    return a.type === b.type && a.value === b.value && (a.name ?? null) === (b.name ?? null);
  };

  const normalizeElementForPrompt = (element) => {
    if (!element) {
      return null;
    }
    const selector = locatorToSelector(element.locator);
    const attributes = element.attributes
      ? Object.fromEntries(
          Object.entries(element.attributes)
            .filter(([key, value]) => typeof value === "string" && value.length <= 80)
            .slice(0, 6)
        )
      : null;

    return {
      tag: element.tag,
      role: element.role,
      label: element.label,
      text: element.text,
      context: element.context,
      locator: element.locator || null,
      selector,
      position: element.position || null,
      confidence: element.confidence ?? null,
      attributes,
    };
  };

  const findElementSummaryForMatch = (match) => {
    if (!domSummary.value?.elements || !match) {
      return null;
    }

    const candidates = domSummary.value.elements;

    if (match.locator) {
      const found = candidates.find((element) => locatorsEqual(element.locator, match.locator));
      if (found) {
        return found;
      }
    }

    if (match.selector) {
      const normalizedSelector = match.selector.trim();
      const found = candidates.find((element) => locatorToSelector(element.locator) === normalizedSelector);
      if (found) {
        return found;
      }
    }

    return null;
  };

  const stripJsonFences = (text) => {
    if (!text || typeof text !== "string") {
      return text;
    }
    let trimmed = text.trim();
    if (trimmed.startsWith("```")) {
      trimmed = trimmed.replace(/^```[a-zA-Z]*\n?/, "");
    }
    if (trimmed.endsWith("```")) {
      trimmed = trimmed.slice(0, -3);
    }
    return trimmed.trim();
  };

  const parseJsonSafely = (text) => {
    const normalized = stripJsonFences(text);
    if (!normalized) {
      return null;
    }
    try {
      return JSON.parse(normalized);
    } catch (error) {
      logger.warn("Failed to parse JSON response", error);
      return null;
    }
  };

  const normalizeMatchEntry = (entry) => {
    if (!entry || typeof entry !== "object") {
      return null;
    }

    const locator = entry.locator && typeof entry.locator === "object" ? entry.locator : null;
    let selector = typeof entry.selector === "string" ? entry.selector.trim() : null;
    if (!selector && locator) {
      selector = locatorToSelector(locator);
    }

    if (!selector && !locator) {
      return null;
    }

    const confidence =
      typeof entry.confidence === "number" && !Number.isNaN(entry.confidence)
        ? Math.min(1, Math.max(0, entry.confidence))
        : null;

    const actions = Array.isArray(entry.actions)
      ? entry.actions.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim())
      : [];

    const reason =
      typeof entry.reason === "string"
        ? entry.reason.trim()
        : typeof entry.hint === "string"
        ? entry.hint.trim()
        : null;

    const notes =
      typeof entry.notes === "string" ? entry.notes.trim() : typeof entry.note === "string" ? entry.note.trim() : null;

    return {
      selector,
      locator,
      confidence,
      actions,
      reason,
      notes,
    };
  };

  const normalizeDomAnalysisResult = (raw) => {
    if (!raw || typeof raw !== "object") {
      return null;
    }

    const match = normalizeMatchEntry(raw.match);
    const alternativeSource = Array.isArray(raw.alternatives)
      ? raw.alternatives
      : Array.isArray(raw.fallbacks)
      ? raw.fallbacks
      : [];
    const alternatives = alternativeSource.map(normalizeMatchEntry).filter(Boolean).slice(0, 2);
    const notes =
      typeof raw.notes === "string" ? raw.notes.trim() : typeof raw.note === "string" ? raw.note.trim() : null;

    return { match, alternatives, notes };
  };

  const buildDomAnalysisPrompt = (stepText, goal, pageContext) => {
    if (!domSummary.value) {
      return null;
    }

    const elements = Array.isArray(domSummary.value.elements)
      ? domSummary.value.elements.slice(0, 40).map(normalizeElementForPrompt).filter(Boolean)
      : [];

    return JSON.stringify({
      goal,
      step: stepText,
      pageContext,
      domSnapshot: {
        meta: domSummary.value.meta ?? null,
        elements,
      },
    });
  };

  const combineTargetPayload = (match) => {
    if (!match) {
      return null;
    }

    const payload = {};
    if (match.selector) {
      payload.selector = match.selector;
    }
    if (match.locator) {
      payload.locator = match.locator;
    }

    if (!payload.selector && !payload.locator) {
      return null;
    }

    return payload;
  };

  const ensureDomSummary = async () => {
    if (domSummary.value) {
      return domSummary.value;
    }

    if (!domSummaryPromise) {
      domSummaryPromise = (async () => {
        const response = await sendContentMessage({
          type: "HALO_GET_SANITIZED_DOM",
          options: {
            maxTotal: 60,
            maxTextLength: 120,
          },
        }).catch((error) => {
          logger.warn("Failed to request sanitized DOM", error);
          return null;
        });

        if (response?.ok && response.summary) {
          domSummary.value = response.summary;
          return domSummary.value;
        }

        if (response?.error) {
          logger.warn("DOM summary response error:", response.error);
        }

        return null;
      })().finally(() => {
        domSummaryPromise = null;
      });
    }

    return domSummaryPromise;
  };

  const runDomAnalysis = async (stepText, goal, pageContext) => {
    const summary = await ensureDomSummary();
    if (!summary) {
      return null;
    }

    const promptPayload = buildDomAnalysisPrompt(stepText, goal, pageContext);
    if (!promptPayload) {
      return null;
    }

    let analysis = null;

    try {
      const systemPrompt =
        promptService.getPrompt("dom_analysis_local") ??
        "You map task descriptions to DOM metadata and choose the element that fulfills the task.";

      const localResult = await chat.create({
        system: systemPrompt,
        messages: promptPayload,
        preferLocal: true,
        allowFallback: false,
        webSearch: false,
      });

      if (localResult?.ok && localResult.text) {
        analysis = normalizeDomAnalysisResult(parseJsonSafely(localResult.text));
      } else if (localResult?.error) {
        logger.warn("Local DOM analysis error:", localResult.error);
      }
    } catch (error) {
      logger.warn("Local DOM analysis threw", error);
    }

    const needsCloudFallback =
      !analysis ||
      !analysis.match ||
      (typeof analysis.match.confidence === "number" && analysis.match.confidence < 0.6);

    if (needsCloudFallback) {
      try {
        const cloudPrompt =
          promptService.getPrompt("dom_analysis_cloud") ??
          "You analyze DOM metadata from the cloud and return the selector that matches the task.";

        const cloudResult = await chat.create({
          system: cloudPrompt,
          messages: promptPayload,
          preferLocal: false,
          allowFallback: false,
          webSearch: false,
        });

        if (cloudResult?.ok && cloudResult.text) {
          const cloudAnalysis = normalizeDomAnalysisResult(parseJsonSafely(cloudResult.text));
          if (cloudAnalysis?.match) {
            analysis = cloudAnalysis;
          }
        } else if (cloudResult?.error) {
          logger.warn("Cloud DOM analysis error:", cloudResult.error);
        }
      } catch (error) {
        logger.warn("Cloud DOM analysis threw", error);
      }
    }

    return analysis;
  };

  const getDomAnalysisForIndex = async (index, todoText, goal, pageContext) => {
    if (domAnalysisCache.has(index)) {
      return domAnalysisCache.get(index);
    }

    if (!todoText) {
      return null;
    }

    const analysis = await runDomAnalysis(todoText, goal, pageContext);
    if (analysis) {
      domAnalysisCache.set(index, analysis);
    }
    return analysis;
  };

  const resetDomContext = () => {
    domSummary.value = null;
    domAnalysisCache.clear();
  };

  return {
    domSummary,
    locatorToSelector,
    findElementSummaryForMatch,
    normalizeElementForPrompt,
    combineTargetPayload,
    ensureDomSummary,
    runDomAnalysis,
    getDomAnalysisForIndex,
    resetDomContext,
    parseJsonSafely,
  };
}
