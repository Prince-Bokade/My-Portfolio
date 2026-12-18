import { PortfolioScene } from "./scene/PortfolioScene.js";
import { createSmoothScroll } from "./utils/scroll.js";
import {
  renderPortfolioContent,
  initRevealObserver,
  initCardInteractions,
  initContactToast,
  initNavigationUI,
} from "./utils/ui.js";

async function bootstrap() {
  renderPortfolioContent();
  initRevealObserver();
  initCardInteractions();
  initContactToast();

  const progressBar = document.getElementById("scroll-progress-bar");
  const canvas = document.getElementById("bg-canvas");
  let scene = null;

  if (canvas) {
    try {
      scene = new PortfolioScene(canvas);
    } catch (err) {
      console.warn("WebGL initialization skipped:", err);
    }
  }

  const scroller = await createSmoothScroll((progress) => {
    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
    if (scene) {
      scene.setScrollProgress(progress);
    }
  });

  initNavigationUI((target) => scroller.scrollTo(target));

  let lastTime = performance.now();
  let rafId = null;

  const tick = (now) => {
    if (document.hidden) {
      rafId = null;
      return;
    }

    const dt = (now - lastTime) / 1000;
    lastTime = now;

    scroller.raf(now);
    if (scene) {
      scene.update(dt);
    }

    rafId = requestAnimationFrame(tick);
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (rafId === null) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  });

  if (!document.hidden) {
    rafId = requestAnimationFrame(tick);
  }
}

bootstrap();
