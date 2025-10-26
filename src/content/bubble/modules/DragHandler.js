import { SPRING_CONFIG } from "../config/physics.js";

export class DragHandler {
  constructor(element, springPhysics, onClickCallback) {
    this.element = element;
    this.springPhysics = springPhysics;
    this.onClickCallback = onClickCallback;

    this.dragging = false;
    this.moved = false;
    this.offset = { x: 0, y: 0 };
    this.lastPositions = [];

    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
  }

  attach() {
    this.element.addEventListener("mousedown", this.handleMouseDown);
    document.addEventListener("mousemove", this.handleMouseMove);
    document.addEventListener("mouseup", this.handleMouseUp);
  }

  detach() {
    this.element.removeEventListener("mousedown", this.handleMouseDown);
    document.removeEventListener("mousemove", this.handleMouseMove);
    document.removeEventListener("mouseup", this.handleMouseUp);
  }

  handleMouseDown(e) {
    this.dragging = true;
    this.moved = false;
    this.offset.x = e.clientX - this.element.offsetLeft;
    this.offset.y = e.clientY - this.element.offsetTop;

    this.springPhysics.stop();

    this.lastPositions = [];
  }

  handleMouseMove(e) {
    if (!this.dragging) return;

    this.moved = true;
    const newX = e.clientX - this.offset.x;
    const newY = e.clientY - this.offset.y;

    this.element.style.left = newX + "px";
    this.element.style.top = newY + "px";

    this.lastPositions.push({
      x: newX,
      y: newY,
      time: performance.now(),
    });
    if (this.lastPositions.length > 5) {
      this.lastPositions.shift();
    }
  }

  handleMouseUp() {
    if (!this.dragging) return;
    this.dragging = false;

    if (!this.moved) {
      if (this.onClickCallback) {
        this.onClickCallback();
      }
      return;
    }

    if (this.lastPositions.length >= 2) {
      const last = this.lastPositions[this.lastPositions.length - 1];
      const first = this.lastPositions[0];
      const timeDelta = last.time - first.time;

      if (timeDelta > 0) {
        const velocityX = ((last.x - first.x) / timeDelta) * 1000 * SPRING_CONFIG.velocityScale;
        const velocityY = ((last.y - first.y) / timeDelta) * 1000 * SPRING_CONFIG.velocityScale;

        this.springPhysics.start(last.x, last.y, velocityX, velocityY);
      }
    }
  }
}
