import { resolveLocator } from "./domSanitizer.js";

export const HighlightEffect = Object.freeze({
  BLUR_FOCUS: "blur-focus",
  HALO_PINK: "halo-pink",
  HALO_BLUE: "halo-blue",
  HALO_GREEN: "halo-green",
});

const HALO_SHADOWS = {
  [HighlightEffect.HALO_PINK]: "0 0 10px 7px rgba(255,105,180,0.6)",
  [HighlightEffect.HALO_BLUE]: "0 0 10px 7px rgba(0,191,255,0.6)",
  [HighlightEffect.HALO_GREEN]: "0 0 10px 7px rgba(0,255,127,0.6)",
};

const blurState = {
  target: null,
  styledElements: new Map(),
};

const haloStates = new Map();

export function applyHighlightEffect(targetReference, effectName) {
  cleanupDetachedElements();
  const element = resolveTarget(targetReference);
  if (!element) {
    return false;
  }

  switch (effectName) {
    case HighlightEffect.BLUR_FOCUS:
      return enableBlur(element);
    case HighlightEffect.HALO_PINK:
    case HighlightEffect.HALO_BLUE:
    case HighlightEffect.HALO_GREEN:
      return setHalo(element, effectName, true);
    default:
      return false;
  }
}

export function removeHighlightEffect(targetReference, effectName) {
  cleanupDetachedElements();
  const element = resolveTarget(targetReference);
  if (!element) {
    return false;
  }

  switch (effectName) {
    case HighlightEffect.BLUR_FOCUS:
      return disableBlurFor(element);
    case HighlightEffect.HALO_PINK:
    case HighlightEffect.HALO_BLUE:
    case HighlightEffect.HALO_GREEN:
      return setHalo(element, effectName, false);
    default:
      return false;
  }
}

export function toggleHighlightEffect(targetReference, effectName) {
  cleanupDetachedElements();
  const element = resolveTarget(targetReference);
  if (!element) {
    return false;
  }

  if (isEffectActive(element, effectName)) {
    return removeHighlightEffect(element, effectName);
  }
  return applyHighlightEffect(element, effectName);
}

export function clearHighlightEffects(targetReference) {
  cleanupDetachedElements();
  const element = resolveTarget(targetReference);
  if (!element) {
    return false;
  }

  let changed = false;
  if (blurState.target === element) {
    disableBlur();
    changed = true;
  }

  const haloState = haloStates.get(element);
  if (haloState) {
    for (const effectName of Array.from(haloState.applied)) {
      setHalo(element, effectName, false);
      changed = true;
    }
  }

  return changed;
}

export function clearAllHighlightEffects() {
  cleanupDetachedElements();
  const hadBlur = blurState.target !== null;
  if (hadBlur) {
    disableBlur();
  }

  let haloCleared = false;
  for (const [element, state] of Array.from(haloStates.entries())) {
    for (const effectName of Array.from(state.applied)) {
      setHalo(element, effectName, false);
      haloCleared = true;
    }
  }

  return hadBlur || haloCleared;
}

export function describeActiveEffects() {
  cleanupDetachedElements();

  const response = {
    blur: blurState.target ? buildElementDescriptor(blurState.target) : null,
    halos: [],
  };

  for (const [element, state] of haloStates.entries()) {
    response.halos.push({
      target: buildElementDescriptor(element),
      effects: Array.from(state.applied),
    });
  }

  return response;
}

function enableBlur(target) {
  if (blurState.target === target) {
    return true;
  }

  disableBlur();

  if (!document.contains(target)) {
    return false;
  }

  const styledElements = new Map();
  applyRecursiveBlur(document.body, target, styledElements);

  blurState.target = target;
  blurState.styledElements = styledElements;
  return true;
}

function disableBlurFor(element) {
  if (blurState.target !== element) {
    return false;
  }
  disableBlur();
  return true;
}

function disableBlur() {
  for (const [element, previousFilter] of blurState.styledElements.entries()) {
    if (!element) {
      continue;
    }
    if (previousFilter === null || previousFilter === "") {
      element.style.removeProperty("filter");
    } else {
      element.style.filter = previousFilter;
    }
  }

  blurState.target = null;
  blurState.styledElements.clear();
}

function applyRecursiveBlur(root, target, styledElements) {
  if (root === target) {
    return;
  }

  if (!root || !root.children) {
    return;
  }

  for (const child of root.children) {
    if (!(child instanceof Element)) {
      continue;
    }

    if (child.contains(target)) {
      applyRecursiveBlur(child, target, styledElements);
    } else {
      const previousFilter = child.style.filter || null;
      styledElements.set(child, previousFilter);

      child.style.filter = previousFilter && previousFilter.length > 0 ? `${previousFilter} blur(5px)` : "blur(5px)";
    }
  }
}

function setHalo(element, effectName, enabled) {
  const shadow = HALO_SHADOWS[effectName];
  if (!shadow) {
    return false;
  }

  let state = haloStates.get(element);
  if (!state) {
    state = {
      originalShadow: element.style.boxShadow || "",
      applied: new Set(),
    };
    haloStates.set(element, state);
  }

  const alreadyApplied = state.applied.has(effectName);
  if (enabled) {
    if (alreadyApplied) {
      return true;
    }
    state.applied.add(effectName);
  } else {
    if (!alreadyApplied) {
      return false;
    }
    state.applied.delete(effectName);
  }

  if (state.applied.size === 0) {
    if (state.originalShadow) {
      element.style.boxShadow = state.originalShadow;
    } else {
      element.style.removeProperty("box-shadow");
    }
    haloStates.delete(element);
    return true;
  }

  const shadows = state.originalShadow ? [state.originalShadow] : [];
  for (const effect of state.applied) {
    shadows.push(HALO_SHADOWS[effect]);
  }
  element.style.boxShadow = shadows.join(", ");
  return true;
}

function isEffectActive(element, effectName) {
  if (effectName === HighlightEffect.BLUR_FOCUS) {
    return blurState.target === element;
  }

  const state = haloStates.get(element);
  return state ? state.applied.has(effectName) : false;
}

function resolveTarget(targetReference) {
  if (!targetReference) {
    return null;
  }
  if (targetReference instanceof Element) {
    return targetReference;
  }
  if (typeof targetReference === "string") {
    if (targetReference.startsWith("#")) {
      const byId = document.getElementById(targetReference.slice(1));
      if (byId) {
        return byId;
      }
    }
    try {
      return document.querySelector(targetReference);
    } catch (error) {
      return null;
    }
  }
  return resolveLocator(targetReference);
}

function cleanupDetachedElements() {
  if (blurState.target && !document.contains(blurState.target)) {
    disableBlur();
  }

  for (const [element] of Array.from(haloStates.entries())) {
    if (!document.contains(element)) {
      haloStates.delete(element);
    }
  }
}

function buildElementDescriptor(element) {
  const tag = element.tagName.toLowerCase();
  const id = element.id ? `#${element.id}` : "";
  const classes = element.classList.length ? `.${Array.from(element.classList).slice(0, 2).join(".")}` : "";
  return `${tag}${id}${classes}` || tag;
}
