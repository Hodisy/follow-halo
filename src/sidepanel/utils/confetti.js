const CONFETTI_COLORS = ["#7c3aed", "#22d3ee", "#f97316", "#facc15", "#10b981", "#ef4444"];
let stylesInjected = false;

function ensureStyles() {
  if (stylesInjected) return;
  stylesInjected = true;

  const style = document.createElement("style");
  style.id = "halo-confetti-styles";
  style.textContent = `
    @keyframes halo-confetti-fall {
      0% {
        transform: translateY(-10vh) rotateZ(0deg);
        opacity: 0;
      }
      10% {
        opacity: 1;
      }
      100% {
        transform: translateY(110vh) rotateZ(360deg);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
}

function createConfettiPiece() {
  const piece = document.createElement("span");
  piece.className = "halo-confetti-piece";
  const size = 6 + Math.random() * 6;
  const duration = 2000 + Math.random() * 1800;
  const delay = Math.random() * 200;
  const x = Math.random() * 100;
  const rotate = Math.random() * 360;

  Object.assign(piece.style, {
    position: "absolute",
    top: "-5vh",
    left: `${x}vw`,
    width: `${size}px`,
    height: `${size * (0.4 + Math.random())}px`,
    backgroundColor: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    borderRadius: "2px",
    transform: `rotate(${rotate}deg)`,
    animation: `halo-confetti-fall ${duration}ms cubic-bezier(0.42, 0, 0.58, 1) ${delay}ms forwards`,
    opacity: "0",
    pointerEvents: "none",
  });

  return piece;
}

export function launchConfetti({ count = 90, duration = 2800 } = {}) {
  if (typeof document === "undefined") {
    return;
  }

  ensureStyles();

  const container = document.createElement("div");
  container.className = "halo-confetti-container";
  Object.assign(container.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: "100vw",
    height: "100vh",
    pointerEvents: "none",
    overflow: "visible",
    zIndex: "2147483000",
  });

  for (let i = 0; i < count; i += 1) {
    container.appendChild(createConfettiPiece());
  }

  document.body.appendChild(container);

  window.setTimeout(() => {
    container.remove();
  }, duration);
}
