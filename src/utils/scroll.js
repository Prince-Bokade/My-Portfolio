export async function createSmoothScroll(onProgress) {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lenis = null;
  let maxScroll = 1;

  const updateMaxScroll = () => {
    maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
  };

  const computeProgress = () => {
    return Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
  };

  updateMaxScroll();
  window.addEventListener("resize", updateMaxScroll, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateMaxScroll);
  }

  if (!prefersReducedMotion) {
    try {
      const mod = await import("lenis");
      const Lenis = mod.default || mod.Lenis;
      if (Lenis) {
        lenis = new Lenis({
          duration: 0.9,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 1.0,
          syncTouch: false,
        });

        lenis.on("scroll", ({ progress }) => {
          onProgress(typeof progress === "number" ? progress : computeProgress());
        });
      }
    } catch (err) {
      console.warn("Lenis CDN unavailable, falling back to native smooth scroll:", err);
    }
  }

  if (!lenis) {
    let rafPending = false;
    window.addEventListener(
      "scroll",
      () => {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
          rafPending = false;
          onProgress(computeProgress());
        });
      },
      { passive: true }
    );
  }

  onProgress(computeProgress());

  return {
    raf(timeMs) {
      if (lenis) {
        lenis.raf(timeMs);
      }
    },
    scrollTo(target) {
      if (lenis) {
        lenis.scrollTo(target, { offset: -24 });
      } else {
        const el = typeof target === "string" ? document.querySelector(target) : target;
        if (el) {
          el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
        }
      }
    },
    destroy() {
      window.removeEventListener("resize", updateMaxScroll);
      if (lenis) {
        lenis.destroy();
      }
    },
  };
}
