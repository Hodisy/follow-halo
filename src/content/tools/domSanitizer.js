const ELEMENT_CONFIG = [
  { selector: "nav a[href]", kind: "nav-link", baseScore: 90 },
  { selector: "[role='menuitem']", kind: "menuitem", baseScore: 95 },
  { selector: "[role='tab']", kind: "tab", baseScore: 92 },
  { selector: "header a[href]", kind: "header-link", baseScore: 88 },
  { selector: "footer a[href]", kind: "footer-link", baseScore: 70 },
  { selector: "button", kind: "button", baseScore: 100 },
  { selector: "[role='button']", kind: "button-role", baseScore: 96 },
  { selector: 'input:not([type="hidden"])', kind: "input", baseScore: 92 },
  { selector: "textarea", kind: "textarea", baseScore: 90 },
  { selector: "select", kind: "select", baseScore: 88 },
  { selector: "form", kind: "form", baseScore: 80 },
  { selector: "a[href]", kind: "link", baseScore: 82 },
  { selector: "label", kind: "label", baseScore: 70 },
  { selector: "h1", kind: "heading", baseScore: 78 },
  { selector: "h2", kind: "heading", baseScore: 75 },
  { selector: "h3", kind: "heading", baseScore: 72 },
  { selector: "section", kind: "section", baseScore: 68 },
  { selector: "article", kind: "section", baseScore: 68 },
  { selector: "aside", kind: "section", baseScore: 65 },
  { selector: "main", kind: "main", baseScore: 70 },
  { selector: "nav", kind: "nav", baseScore: 72 },
  { selector: "header", kind: "header", baseScore: 70 },
  { selector: "footer", kind: "footer", baseScore: 65 },
  { selector: "[id]", kind: "identified-element", baseScore: 82 },
];

const DATA_ATTRIBUTE_CANDIDATES = ["data-testid", "data-test-id", "data-test", "data-qa", "data-automation-id"];

const DEFAULT_MAX_TEXT_LENGTH = 140;
const MAX_CONTEXT_DEPTH = 3;
const EXCLUDED_TEXT_PATTERNS = [
  /\bcookie/i,
  /\bconsent/i,
  /\bgdpr/i,
  /\bnewsletter/i,
  /\bsubscribe/i,
  /\bad[s]?\b/i,
  /\badvert/i,
  /\bpromo/i,
  /\bsponsor/i,
  /\btracking/i,
];
const EXCLUDED_SELECTOR_PATTERNS = [
  /\bcookie/i,
  /\bconsent/i,
  /\bgdpr/i,
  /\bads?\b/i,
  /advert/i,
  /sponsor/i,
  /promo/i,
  /newsletter/i,
  /subscribe/i,
];

export function getDomSummary(options = {}) {
  const {
    maxTotal = 80,
    maxPerKind = 30,
    maxTextLength = DEFAULT_MAX_TEXT_LENGTH,
    maxCharacters = null,
    omitElementFields = [],
    omitMetaFields = [],
  } = options;

  const textLimit = clampNumber(maxTextLength, 40, 400);
  const characterLimit = typeof maxCharacters === "number" && maxCharacters > 0 ? maxCharacters : null;
  const omitElementSet = new Set(omitElementFields);
  const omitMetaSet = new Set(omitMetaFields);

  const candidates = [];
  const seenElements = new Set();
  let orderCounter = 0;

  for (const config of ELEMENT_CONFIG) {
    const nodes = document.querySelectorAll(config.selector);
    for (const element of nodes) {
      if (seenElements.has(element)) {
        continue;
      }

      if (!isElementEligible(element, textLimit)) {
        continue;
      }

      const summary = buildElementSummary(element, config.kind, textLimit);
      if (!summary) {
        continue;
      }

      if (shouldExcludeElement(element, summary)) {
        continue;
      }

      const score = calculateRelevanceScore(element, summary, config);
      if (score <= 0) {
        continue;
      }

      summary.confidence = roundTo(score, 1);

      candidates.push({
        summary,
        score,
        order: orderCounter++,
      });

      seenElements.add(element);
    }
  }

  if (candidates.length === 0) {
    const meta = {
      title: safeTrim(document.title || "", textLimit),
      url: window.location.href,
    };
    applyMetaOmit(meta, omitMetaSet);
    return {
      meta,
      elements: [],
    };
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.order - b.order;
  });

  const elements = [];
  const perKindCounters = new Map();
  let runningCharacterTotal = 0;

  for (const candidate of candidates) {
    if (elements.length >= maxTotal) {
      break;
    }

    const kind = candidate.summary.kind;
    const currentCount = perKindCounters.get(kind) || 0;
    if (currentCount >= maxPerKind) {
      continue;
    }

    const preparedSummary = omitElementSet.size
      ? omitElementFieldsFromSummary(candidate.summary, omitElementSet)
      : { ...candidate.summary };

    const estimatedSize = characterLimit ? estimateJsonLength(preparedSummary) : 0;
    if (characterLimit && runningCharacterTotal + estimatedSize > characterLimit) {
      continue;
    }

    elements.push(preparedSummary);
    perKindCounters.set(kind, currentCount + 1);
    if (characterLimit) {
      runningCharacterTotal += estimatedSize;
    }
  }

  const meta = {
    title: safeTrim(document.title || "", textLimit),
    url: window.location.href,
  };
  applyMetaOmit(meta, omitMetaSet);

  return {
    meta,
    elements,
  };
}

function isElementEligible(element, textLimit) {
  if (!(element instanceof Element)) {
    return false;
  }

  if (element.matches("[aria-hidden='true'], [hidden], template, style, script")) {
    return false;
  }

  if (element.matches("input")) {
    const type = element.getAttribute("type");
    if (type === "hidden") {
      return false;
    }
  }

  if (element.matches("button, input, textarea, select") && element.disabled) {
    return false;
  }

  if (!isElementVisible(element)) {
    return false;
  }

  const label = getElementLabel(element, textLimit);
  const textSnippet = getElementText(element, textLimit);
  if (!label && !textSnippet) {
    return false;
  }

  return true;
}

function isElementVisible(element) {
  const style = window.getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function buildElementSummary(element, kind, textLimit) {
  const locator = buildElementLocator(element);
  if (!locator) {
    return null;
  }

  const role = element.getAttribute("role") || null;
  const label = getElementLabel(element, textLimit);
  const textSnippet = getElementText(element, textLimit);

  const attributes = collectRelevantAttributes(element, textLimit);
  const context = describeElementContext(element);
  const rect = element.getBoundingClientRect();

  return {
    locator,
    kind,
    tag: element.tagName.toLowerCase(),
    role,
    label: label || null,
    text: textSnippet || null,
    attributes: Object.keys(attributes).length > 0 ? attributes : null,
    context: context.length ? context : null,
    position: {
      top: roundTo(rect.top, 1),
      left: roundTo(rect.left, 1),
      width: roundTo(rect.width, 1),
      height: roundTo(rect.height, 1),
    },
  };
}

function shouldExcludeElement(element, summary) {
  const textValues = [summary.label, summary.text].filter(Boolean).map((value) => value.toLowerCase());

  for (const value of textValues) {
    if (EXCLUDED_TEXT_PATTERNS.some((pattern) => pattern.test(value))) {
      return true;
    }
  }

  let current = element;
  let depth = 0;
  while (current && current !== document.body && depth < 4) {
    const id = (current.id || "").toLowerCase();
    if (matchesExcludedSelectorToken(id)) {
      return true;
    }

    for (const className of current.classList) {
      const classLower = className.toLowerCase();
      if (matchesExcludedSelectorToken(classLower)) {
        return true;
      }
    }

    depth += 1;
    current = current.parentElement;
  }

  return false;
}

function matchesExcludedSelectorToken(value) {
  if (!value) {
    return false;
  }
  return EXCLUDED_SELECTOR_PATTERNS.some((pattern) => pattern.test(value));
}

function calculateRelevanceScore(element, summary, config) {
  let score = typeof config.baseScore === "number" ? config.baseScore : 60;

  if (summary.attributes?.id) {
    score += 15;
  }

  const attributeScore = getAttributeSignalScore(summary.attributes);
  score += attributeScore;

  const text = summary.label || summary.text || "";
  if (text.length >= 4 && text.length <= 120) {
    score += 12;
  } else if (text.length > 120) {
    score += 6;
  }

  score += getStructureScore(element);

  const area = summary.position.width * summary.position.height;
  if (area < 400) {
    score -= 10;
  } else if (area > 30000) {
    score -= 5;
  }

  if (summary.kind === "section" || summary.kind === "main" || summary.kind === "nav") {
  }

  return score;
}

function getAttributeSignalScore(attributes) {
  if (!attributes) {
    return 0;
  }

  let score = 0;
  if (attributes["data-testid"] || attributes["data-test-id"] || attributes["data-test"]) {
    score += 8;
  }

  if (attributes["data-qa"] || attributes["data-automation-id"]) {
    score += 6;
  }

  if (attributes.name) {
    score += 4;
  }

  return score;
}

function getStructureScore(element) {
  let score = 0;
  if (element.closest("nav")) {
    score += 10;
  }
  if (element.closest("header")) {
    score += 6;
  }
  if (element.closest("main")) {
    score += 8;
  }
  if (element.closest("section, article")) {
    score += 6;
  }
  if (element.closest("aside")) {
    score += 4;
  }
  return score;
}

function omitElementFieldsFromSummary(summary, omitSet) {
  const clone = {};
  for (const [key, value] of Object.entries(summary)) {
    if (!omitSet.has(key)) {
      clone[key] = value;
    }
  }
  return clone;
}

function applyMetaOmit(meta, omitSet) {
  if (!omitSet.size) {
    return;
  }
  for (const key of omitSet) {
    delete meta[key];
  }
}

function estimateJsonLength(object) {
  try {
    return JSON.stringify(object).length;
  } catch (error) {
    return 0;
  }
}

function clampNumber(value, min, max) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

function collectRelevantAttributes(element, textLimit) {
  const attrs = {};

  if (element.id) {
    attrs.id = element.id;
  }

  const name = element.getAttribute("name");
  if (name) {
    attrs.name = name;
  }

  const placeholder = element.getAttribute("placeholder");
  if (placeholder) {
    attrs.placeholder = safeTrim(placeholder, textLimit);
  }

  const ariaLabel = element.getAttribute("aria-label");
  if (ariaLabel) {
    attrs["aria-label"] = safeTrim(ariaLabel, textLimit);
  }

  const ariaDescribedBy = element.getAttribute("aria-describedby");
  if (ariaDescribedBy) {
    attrs["aria-describedby"] = ariaDescribedBy;
  }

  if (element.matches("a[href]")) {
    attrs.href = element.getAttribute("href");
  }

  if (element.matches("input")) {
    const type = element.getAttribute("type");
    if (type) {
      attrs.type = type;
    }
    const value = element.value;
    if (value && type !== "password") {
      attrs.value = safeTrim(value, textLimit);
    }
  }

  return attrs;
}

function getElementLabel(element, textLimit) {
  const ariaLabel = element.getAttribute("aria-label");
  if (ariaLabel) {
    return safeTrim(ariaLabel, textLimit);
  }

  const labelId = element.getAttribute("aria-labelledby");
  if (labelId) {
    const referenced = document.getElementById(labelId);
    if (referenced) {
      return safeTrim(referenced.innerText || referenced.textContent || "", textLimit);
    }
  }

  if (element.matches("input, textarea, select")) {
    const placeholder = element.getAttribute("placeholder");
    if (placeholder) {
      return safeTrim(placeholder, textLimit);
    }

    const id = element.getAttribute("id");
    if (id) {
      const label = document.querySelector(`label[for="${cssEscape(id)}"]`);
      if (label) {
        return safeTrim(label.innerText || label.textContent || "", textLimit);
      }
    }
  }

  return safeTrim(element.innerText || element.textContent || "", textLimit);
}

function getElementText(element, textLimit) {
  if (element.matches("input, textarea")) {
    const value = element.value;
    if (value) {
      return safeTrim(value, textLimit);
    }
    return null;
  }

  return safeTrim(element.innerText || element.textContent || "", textLimit);
}

function describeElementContext(element) {
  const context = [];
  let current = element.parentElement;

  while (current && current !== document.body && context.length < MAX_CONTEXT_DEPTH) {
    const descriptor = describeSingleElement(current);
    if (descriptor) {
      context.unshift(descriptor);
    }
    current = current.parentElement;
  }

  return context;
}

function describeSingleElement(element) {
  const tag = element.tagName.toLowerCase();
  const id = element.id ? `#${element.id}` : "";
  const classes = element.classList.length ? `.${Array.from(element.classList).slice(0, 2).join(".")}` : "";

  const text = safeTrim(element.innerText || element.textContent || "", 40);

  const descriptor = `${tag}${id}${classes}`.trim();
  if (!descriptor) {
    return null;
  }

  if (text) {
    return `${descriptor} [${text}]`;
  }

  return descriptor;
}

function buildElementLocator(element) {
  if (element.id && isIdUnique(element.id)) {
    return { type: "id", value: element.id };
  }

  for (const attr of DATA_ATTRIBUTE_CANDIDATES) {
    const value = element.getAttribute(attr);
    if (value && isAttributeUnique(attr, value)) {
      return { type: "attribute", name: attr, value };
    }
  }

  const cssPath = buildCssPath(element);
  if (!cssPath) {
    return null;
  }

  return { type: "css", value: cssPath };
}

function isIdUnique(id) {
  const decodedId = cssEscape(id);
  const matches = document.querySelectorAll(`#${decodedId}`);
  return matches.length === 1;
}

function isAttributeUnique(name, value) {
  const selector = `[${name}="${cssEscape(value)}"]`;
  const matches = document.querySelectorAll(selector);
  return matches.length === 1;
}

function buildCssPath(element) {
  const path = [];
  let current = element;

  while (current && current.nodeType === Node.ELEMENT_NODE && current !== document.body) {
    let selector = current.tagName.toLowerCase();

    if (current.id) {
      selector += `#${cssEscape(current.id)}`;
      path.unshift(selector);
      break;
    }

    if (current.classList.length) {
      const classTokens = Array.from(current.classList).slice(0, 2).map(cssEscape);
      if (classTokens.length) {
        selector += `.${classTokens.join(".")}`;
      }
    }

    const siblings = current.parentElement
      ? Array.from(current.parentElement.children).filter((node) => node.tagName === current.tagName)
      : [];
    if (siblings.length > 1) {
      const index = siblings.indexOf(current) + 1;
      selector += `:nth-of-type(${index})`;
    }

    path.unshift(selector);
    current = current.parentElement;
  }

  if (current === document.body) {
    path.unshift("body");
  }

  const composed = path.join(" > ");
  try {
    return document.querySelector(composed) === element ? composed : null;
  } catch (error) {
    return null;
  }
}

function cssEscape(value) {
  const stringValue = String(value);
  if (window.CSS && typeof window.CSS.escape === "function") {
    return window.CSS.escape(stringValue);
  }
  return stringValue.replace(/([\0-\x1F\x7F]|^-?\d|[^a-zA-Z0-9_-])/g, (match) => {
    const hex = match.codePointAt(0).toString(16).toUpperCase();
    return `\\${hex} `;
  });
}

export function resolveLocator(locator) {
  if (!locator || typeof locator !== "object") {
    return null;
  }

  switch (locator.type) {
    case "id":
      return document.getElementById(locator.value);
    case "attribute":
      if (!locator.name || typeof locator.value !== "string") {
        return null;
      }
      try {
        const selector = `[${locator.name}="${cssEscape(locator.value)}"]`;
        return document.querySelector(selector);
      } catch (error) {
        return null;
      }
    case "css":
      try {
        return document.querySelector(locator.value);
      } catch (error) {
        return null;
      }
    default:
      return null;
  }
}

function safeTrim(text, maxLength) {
  if (!text) {
    return "";
  }
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length > maxLength) {
    return `${normalized.slice(0, maxLength - 3)}...`;
  }
  return normalized;
}

function roundTo(value, precision) {
  const multiplier = Math.pow(10, precision);
  return Math.round(value * multiplier) / multiplier;
}
