if (window.__FOLLOW_HALO_ACTIVE__) {
  console.warn("[Follow Halo] Content has already been injected");
  throw new Error("Follow Halo already active");
}

window.__FOLLOW_HALO_ACTIVE__ = true;

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "TOGGLE_OVERLAY") {
    openOverlay();
  } else if (msg.type === "CLOSE_OVERLAY") {
    closeOverlay();
  }
});

function openOverlay() {
  console.log("open");
}

function closeOverlay() {
  console.log("close");
}

console.log("Run content");
