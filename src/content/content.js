import { createApp } from "vue";
import HaloDock from "./HaloDock.vue";

let app = null;
let root = null;
let styleEl = null;

if (window.__FOLLOW_HALO_ACTIVE__) {
  console.warn("[Follow Halo] Content has already been injected");
  throw new Error("Follow Halo already active");
}

window.__FOLLOW_HALO_ACTIVE__ = true;

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "TOGGLE_OVERLAY") {
    if (root) {
      closeOverlay();
    } else {
      openOverlay();
    }
  } else if (msg.type === "CLOSE_OVERLAY") {
    closeOverlay();
  }
});

function openOverlay() {
  if (root) return;

  root = document.createElement("div");
  root.id = "halo-dock-root";
  document.body.appendChild(root);

  styleEl = document.createElement("style");
  styleEl.id = "halo-dock-style";

  const haloStyles = {
    "body.halo-docked": {
      transition: "margin-right 0.3s ease",
      "margin-right": "340px !important",
    },
    "#halo-dock-root": {
      position: "fixed",
      top: "0",
      right: "0",
      width: "340px",
      height: "100vh",
      background: "#fff",
      "border-left": "1px solid #e5e7eb",
      "box-shadow": "-4px 0 12px rgba(0,0,0,0.1)",
      "z-index": "2147483647",
      transform: "translateX(100%)",
      transition: "transform 0.3s ease",
    },
    "#halo-dock-root.active": {
      transform: "translateX(0)",
    },
  };

  styleEl.textContent = toCssText(haloStyles);
  document.head.appendChild(styleEl);

  app = createApp(HaloDock);
  app.mount(root);

  document.body.classList.add("halo-docked");
  requestAnimationFrame(() => root.classList.add("active"));
}

function closeOverlay() {
  if (!app || !root) return;

  root.classList.remove("active");
  document.body.classList.remove("halo-docked");

  setTimeout(() => {
    app.unmount();
    root.remove();
    if (styleEl) styleEl.remove();
    app = root = styleEl = null;
  }, 300);
}

const toCssText = (stylesObj) => {
  return Object.entries(stylesObj)
    .map(([selector, rules]) => {
      const body = Object.entries(rules)
        .map(([prop, val]) => `${prop}: ${val};`)
        .join("\n");
      return `${selector} {\n${body}\n}`;
    })
    .join("\n\n");
};

openOverlay();
