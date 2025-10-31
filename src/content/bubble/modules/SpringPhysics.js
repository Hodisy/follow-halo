import { SPRING_CONFIG, SCREEN_MARGIN, BUBBLE_SIZE } from "../config/physics.js";

export class SpringPhysics {
  constructor(element) {
    this.element = element;
    this.animationId = null;
    this.onAnimationEnd = null;
  }

  start(startX, startY, velocityX, velocityY) {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    let currentX = startX;
    let currentY = startY;
    let currentVelocityX = velocityX;
    let currentVelocityY = velocityY;
    let lastTime = performance.now();

    const animate = () => {
      const now = performance.now();
      const deltaTime = Math.min((now - lastTime) / 1000, 0.016);
      lastTime = now;

      const { damping } = SPRING_CONFIG;
      const dampingFactor = Math.exp(-damping * deltaTime);

      currentVelocityX *= dampingFactor;
      currentVelocityY *= dampingFactor;

      currentX += currentVelocityX * deltaTime;
      currentY += currentVelocityY * deltaTime;

      const maxX = window.innerWidth - BUBBLE_SIZE - SCREEN_MARGIN;
      const maxY = window.innerHeight - BUBBLE_SIZE - SCREEN_MARGIN;
      const minX = SCREEN_MARGIN;
      const minY = SCREEN_MARGIN;

      const { stiffness } = SPRING_CONFIG;
      const BOUNCE_DAMPING = 0.5;

      if (currentX < minX) {
        if (currentVelocityX < 0) {
          currentVelocityX = -currentVelocityX * BOUNCE_DAMPING;
        }
        const penetration = minX - currentX;
        const springForceX = penetration * stiffness;
        currentVelocityX += springForceX * deltaTime;
      } else if (currentX > maxX) {
        if (currentVelocityX > 0) {
          currentVelocityX = -currentVelocityX * BOUNCE_DAMPING;
        }
        const penetration = currentX - maxX;
        const springForceX = -penetration * stiffness;
        currentVelocityX += springForceX * deltaTime;
      }

      if (currentY < minY) {
        if (currentVelocityY < 0) {
          currentVelocityY = -currentVelocityY * BOUNCE_DAMPING;
        }
        const penetration = minY - currentY;
        const springForceY = penetration * stiffness;
        currentVelocityY += springForceY * deltaTime;
      } else if (currentY > maxY) {
        if (currentVelocityY > 0) {
          currentVelocityY = -currentVelocityY * BOUNCE_DAMPING;
        }
        const penetration = currentY - maxY;
        const springForceY = -penetration * stiffness;
        currentVelocityY += springForceY * deltaTime;
      }

      this.element.style.left = currentX + "px";
      this.element.style.top = currentY + "px";

      const speed = Math.sqrt(currentVelocityX ** 2 + currentVelocityY ** 2);
      if (speed > 0.5) {
        this.animationId = requestAnimationFrame(animate);
      } else {
        this.animationId = null;
        if (this.onAnimationEnd) {
          this.onAnimationEnd();
        }
      }
    };

    this.animationId = requestAnimationFrame(animate);
  }

  moveTo(targetX, targetY) {
    const rect = this.element.getBoundingClientRect();
    const currentX = rect.left;
    const currentY = rect.top;

    const velocityScale = SPRING_CONFIG.velocityScale;
    const velocityX = (targetX - currentX) * velocityScale;
    const velocityY = (targetY - currentY) * velocityScale;

    this.start(currentX, currentY, velocityX, velocityY);
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}
