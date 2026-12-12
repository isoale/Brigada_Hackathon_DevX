import { useEffect, useRef, type ReactNode } from "react";

/**
 * Card inclinable del hero: rota suave hacia el cursor con puntero fino y pinta
 * un reflejo que lo sigue. Se apaga con reduced motion. La inclinación es
 * puramente decorativa: el contenido y los datos no cambian.
 */
export function TiltCard({
  children,
  className = "",
  sceneClassName = "",
}: {
  children: ReactNode;
  className?: string;
  sceneClassName?: string;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = scene.current;
    const target = card.current;
    if (!area || !target) return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const MAX_TILT = 8;
    const clamp = (value: number) => Math.min(0.5, Math.max(-0.5, value));

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frameId = 0;
    let listening = false;

    const apply = () => {
      const tiltX = -currentY * 2 * MAX_TILT;
      const tiltY = currentX * 2 * MAX_TILT;
      target.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
      target.style.setProperty("--mx", (-currentX * 2).toFixed(3));
      target.style.setProperty("--my", (-currentY * 2).toFixed(3));
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      const settled =
        Math.abs(targetX - currentX) < 0.0005 &&
        Math.abs(targetY - currentY) < 0.0005;
      if (settled) {
        currentX = targetX;
        currentY = targetY;
      }
      apply();
      frameId = settled ? 0 : window.requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (!frameId) frameId = window.requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      const rect = area.getBoundingClientRect();
      const relativeX = (event.clientX - rect.left) / rect.width;
      const relativeY = (event.clientY - rect.top) / rect.height;
      targetX = clamp(relativeX - 0.5);
      targetY = clamp(relativeY - 0.5);
      target.style.setProperty("--gx", `${(relativeX * 100).toFixed(2)}%`);
      target.style.setProperty("--gy", `${(relativeY * 100).toFixed(2)}%`);
      schedule();
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    const reset = () => {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      targetX = 0;
      targetY = 0;
      currentX = 0;
      currentY = 0;
      target.style.removeProperty("transform");
      target.style.removeProperty("--mx");
      target.style.removeProperty("--my");
      target.style.removeProperty("--gx");
      target.style.removeProperty("--gy");
    };

    const enable = () => {
      if (listening) return;
      listening = true;
      area.addEventListener("pointermove", onMove);
      area.addEventListener("pointerleave", onLeave);
      window.addEventListener("blur", reset);
    };

    const disable = () => {
      if (!listening) return;
      listening = false;
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", reset);
      reset();
    };

    const syncTilt = () => {
      if (finePointer.matches && !reduceMotion.matches) enable();
      else disable();
    };

    finePointer.addEventListener("change", syncTilt);
    reduceMotion.addEventListener("change", syncTilt);
    syncTilt();

    return () => {
      disable();
      finePointer.removeEventListener("change", syncTilt);
      reduceMotion.removeEventListener("change", syncTilt);
    };
  }, []);

  return (
    <div ref={scene} className={`tilt-scene ${sceneClassName}`.trim()}>
      <div ref={card} className={`tilt-card ${className}`.trim()}>
        <div className="tilt-glare" aria-hidden="true" />
        <div className="tilt-clip" aria-hidden="true">
          <div className="scanline" />
        </div>
        <div className="tilt-layer" data-depth="12">
          {children}
        </div>
      </div>
    </div>
  );
}
