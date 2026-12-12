import { useEffect, type RefObject } from "react";

/**
 * Movimiento de la landing: revela bloques al entrar en viewport, enciende la
 * tagline palabra por palabra, dibuja la regla y marca el paso activo.
 * Un observer por tipo; nada escucha el scroll sin agrupar.
 */
export function useLandingMotion(root: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const scope = root.current;
    if (!scope) return;
    const revealTargets = Array.from(scope.querySelectorAll<HTMLElement>("[data-reveal]"));

    if (!("IntersectionObserver" in window)) {
      document.documentElement.classList.add("no-reveal");
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.15 },
    );
    revealTargets.forEach((element) => revealObserver.observe(element));

    // Un salto brusco (hash, End, resize) puede dejar bloques arriba del
    // viewport sin haber intersectado nunca.
    let queued = false;
    const sweep = () => {
      queued = false;
      const limit = window.innerHeight;
      revealTargets.forEach((element) => {
        if (element.classList.contains("is-visible")) return;
        if (element.getBoundingClientRect().top < limit) {
          element.classList.add("is-visible");
          revealObserver.unobserve(element);
        }
      });
    };
    const schedule = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(sweep);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    schedule();

    const tagline = scope.querySelector<HTMLElement>("[data-tagline]");
    let taglineObserver: IntersectionObserver | null = null;
    if (tagline) {
      const words = Array.from(tagline.querySelectorAll<HTMLElement>("[data-word]"));
      taglineObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            words.forEach((word) => word.classList.add("is-lit"));
            taglineObserver?.disconnect();
          }
        },
        { threshold: 0.4 },
      );
      taglineObserver.observe(tagline);
    }

    const rule = scope.querySelector<HTMLElement>("[data-rule-draw]");
    let ruleObserver: IntersectionObserver | null = null;
    if (rule) {
      ruleObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-drawn");
            ruleObserver?.disconnect();
          }
        },
        { threshold: 0.5 },
      );
      ruleObserver.observe(rule);
    }

    const steps = Array.from(scope.querySelectorAll<HTMLElement>("[data-step-card]"));
    let stepObserver: IntersectionObserver | null = null;
    if (steps.length > 0) {
      stepObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            entry.target.classList.toggle("is-active", entry.isIntersecting);
          }
        },
        { rootMargin: "-38% 0px -38% 0px", threshold: 0 },
      );
      steps.forEach((card) => stepObserver?.observe(card));
    }

    return () => {
      revealObserver.disconnect();
      taglineObserver?.disconnect();
      ruleObserver?.disconnect();
      stepObserver?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [root]);
}
