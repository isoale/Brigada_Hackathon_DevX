import { useEffect, useRef } from "react";

/**
 * Campo de partículas del hero: puntos luminosos que ascienden, como la plata
 * que se libera segundo a segundo. Sin dependencias. Se pausa fuera de viewport
 * o con la pestaña oculta; con prefers-reduced-motion dibuja un único cuadro.
 */
export function FlowField({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = host.current;
    const surface = canvas.current;
    const ctx = surface?.getContext("2d");
    if (!node || !surface || !ctx) return;

    interface Particle {
      x: number;
      y: number;
      size: number;
      speed: number;
      drift: number;
      phase: number;
      alpha: number;
      sprite: HTMLCanvasElement;
    }

    const colors = [
      { r: 155, g: 232, b: 184 },
      { r: 94, g: 231, b: 255 },
      { r: 234, g: 255, b: 255 },
    ];

    const makeSprite = (color: { r: number; g: number; b: number }) => {
      const size = 64;
      const sprite = document.createElement("canvas");
      sprite.width = size;
      sprite.height = size;
      const spriteCtx = sprite.getContext("2d");
      if (spriteCtx) {
        const half = size / 2;
        const gradient = spriteCtx.createRadialGradient(half, half, 0, half, half, half);
        gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, 0.9)`);
        gradient.addColorStop(0.35, `rgba(${color.r}, ${color.g}, ${color.b}, 0.32)`);
        gradient.addColorStop(1, `rgba(${color.r}, ${color.g}, ${color.b}, 0)`);
        spriteCtx.fillStyle = gradient;
        spriteCtx.fillRect(0, 0, size, size);
      }
      return sprite;
    };

    const sprites = colors.map(makeSprite);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 1;
    let height = 1;
    let particles: Particle[] = [];
    let frame = 0;
    let last = 0;
    let running = false;
    let visible = false;
    let destroyed = false;

    const spawn = (initial: boolean): Particle => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : height + Math.random() * 48,
      size: 3 + Math.random() * 14,
      speed: 10 + Math.random() * 34,
      drift: (Math.random() - 0.5) * 16,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.1 + Math.random() * 0.35,
      sprite: sprites[Math.floor(Math.random() * sprites.length)] as HTMLCanvasElement,
    });

    const density = () =>
      Math.round(Math.min(64, Math.max(24, (width * height) / 24000)));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const particle of particles) {
        ctx.globalAlpha = particle.alpha;
        ctx.drawImage(
          particle.sprite,
          particle.x - particle.size / 2,
          particle.y - particle.size / 2,
          particle.size,
          particle.size,
        );
      }
      ctx.globalAlpha = 1;
    };

    const step = (now: number) => {
      if (!running) return;
      const delta = last === 0 ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      for (let index = 0; index < particles.length; index += 1) {
        const particle = particles[index] as Particle;
        particle.y -= particle.speed * delta;
        particle.x += Math.sin(particle.phase + now / 1800) * particle.drift * delta;
        if (particle.y < -particle.size) particles[index] = spawn(false);
      }
      draw();
      frame = window.requestAnimationFrame(step);
    };

    const start = () => {
      if (running || destroyed || !visible || document.hidden || reduceMotion.matches) return;
      running = true;
      last = 0;
      frame = window.requestAnimationFrame(step);
    };

    const stop = () => {
      running = false;
      window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const resize = () => {
      const rect = node.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      surface.width = Math.round(width * dpr);
      surface.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: density() }, () => spawn(true));
      draw();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible = entry.isIntersecting;
          if (visible) start();
          else stop();
        }
      },
      { threshold: 0 },
    );

    const resizeObserver = new ResizeObserver(resize);
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    const onMotion = () => {
      if (reduceMotion.matches) {
        stop();
        draw();
      } else {
        start();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    reduceMotion.addEventListener("change", onMotion);
    resize();
    observer.observe(node);
    resizeObserver.observe(node);

    return () => {
      destroyed = true;
      stop();
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduceMotion.removeEventListener("change", onMotion);
    };
  }, []);

  return (
    <div className={`flow-field ${className}`.trim()} aria-hidden="true">
      <canvas ref={canvas} className="block" />
    </div>
  );
}
