import { useEffect, useRef } from "react";

/** Halo suave que sigue al cursor. Solo con puntero fino y sin reduced motion. */
export function CursorGlow() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = glow.current;
    if (!node) return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;
    let listening = false;

    const tick = () => {
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;
      node.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
      const settled =
        Math.abs(targetX - currentX) < 0.5 && Math.abs(targetY - currentY) < 0.5;
      frame = settled ? 0 : window.requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!node.classList.contains("is-on")) {
        currentX = targetX;
        currentY = targetY;
        node.classList.add("is-on");
      }
      schedule();
    };

    const enable = () => {
      if (listening || !finePointer.matches || reduceMotion.matches) return;
      listening = true;
      window.addEventListener("pointermove", onMove, { passive: true });
    };

    const disable = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("pointermove", onMove);
      node.classList.remove("is-on");
      window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const sync = () => {
      if (finePointer.matches && !reduceMotion.matches) enable();
      else disable();
    };

    finePointer.addEventListener("change", sync);
    reduceMotion.addEventListener("change", sync);
    sync();

    return () => {
      disable();
      finePointer.removeEventListener("change", sync);
      reduceMotion.removeEventListener("change", sync);
    };
  }, []);

  return <div ref={glow} className="cursor-glow" aria-hidden="true" />;
}
