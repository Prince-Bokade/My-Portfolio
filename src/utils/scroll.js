export async function createSmoothScroll(onProgress) {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lenis = null;

  const computeProgress = () => {
    const maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
    return Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
  };

  if (!prefersReducedMotion) {
    try {
      const mod = await import("lenis");
      const Lenis = mod.default || mod.Lenis;
      if (Lenis) {
        lenis = new Lenis({
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.5,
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
    window.addEventListener(
      "scroll",
      () => {
        onProgress(computeProgress());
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
      if (lenis) {
        lenis.destroy();
      }
    },
  };
}
