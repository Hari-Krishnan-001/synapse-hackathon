import { useEffect, useRef } from "react";
import { MOTION } from "../lib/motionConfig";

export default function ParticleField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent || !MOTION.enabled || !MOTION.particles) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");
    if (reduce.matches) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -10000, y: -10000 };
    let width = 0, height = 0, points = [], raf = 0;
    let visible = false, tabVisible = document.visibilityState === "visible";
    let frameCount = 0, frameStart = 0, slowMode = (navigator.hardwareConcurrency || 8) <= MOTION.lowPowerConcurrency, disabled = false;
    let nextPulse = 0, pulse = null;
    let pink = "#ff006e", orange = "#ff8a00";

    const readTokens = () => {
      const style = getComputedStyle(document.documentElement);
      pink = style.getPropertyValue("--pink").trim() || pink;
      orange = style.getPropertyValue("--orange").trim() || orange;
    };

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = width < 700;
      const areaCount = Math.floor((width * height) / 22000);
      const cap = mobile ? MOTION.particlesMobile : MOTION.particlesDesktop;
      const count = Math.max(10, Math.min(cap, areaCount || 10));
      points = Array.from({ length: disabled ? 0 : slowMode ? Math.ceil(count / 2) : count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.24,
        vy: (Math.random() - 0.5) * 0.24,
        radius: Math.random() * 1.25 + 0.55,
      }));
    };

    const schedulePulse = (now) => {
      if (!MOTION.signalPulses || now < nextPulse || points.length < 2) return;
      let best = null;
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const dx = points[i].x - points[j].x;
          const dy = points[i].y - points[j].y;
          const distance = Math.hypot(dx, dy);
          if (distance < MOTION.particleConnectionDistance && (!best || distance < best.distance)) {
            best = { from: points[i], to: points[j], distance };
          }
        }
      }
      pulse = best ? { ...best, start: now } : null;
      nextPulse = now + 2000 + Math.random() * 2000;
    };

    const draw = (now) => {
      raf = 0;
      if (!visible || !tabVisible || disabled) return;
      if (!frameStart) frameStart = now;
      frameCount++;
      if (frameCount === MOTION.slowFrameSample) {
        const average = (now - frameStart) / frameCount;
        if (average > MOTION.slowFrameThreshold) {
          if (!slowMode) { slowMode = true; resize(); }
          else { disabled = true; points = []; canvas.style.display = "none"; return; }
        }
        frameCount = 0;
        frameStart = now;
      }

      ctx.clearRect(0, 0, width, height);
      for (const point of points) {
        point.x += point.vx;
        point.y += point.vy;
        if (point.x < 0 || point.x > width) point.vx *= -1;
        if (point.y < 0 || point.y > height) point.vy *= -1;
        if (finePointer.matches) {
          const dx = point.x - mouse.x, dy = point.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 18000) {
            const force = (1 - d2 / 18000) * (d2 < 5000 ? -0.006 : 0.012);
            point.x += dx * force;
            point.y += dy * force;
          }
        }
      }

      const maxDistance = MOTION.particleConnectionDistance;
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const distance = Math.hypot(dx, dy);
          if (distance >= maxDistance) continue;
          ctx.strokeStyle = pink;
          ctx.globalAlpha = 0.2 * (1 - distance / maxDistance);
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
          if (pulse && pulse.from === a && pulse.to === b) {
            const progress = Math.min(1, (now - pulse.start) / 850);
            const x = a.x + (b.x - a.x) * progress;
            const y = a.y + (b.y - a.y) * progress;
            ctx.beginPath();
            ctx.arc(x, y, 2.3, 0, Math.PI * 2);
            ctx.fillStyle = orange;
            ctx.shadowBlur = 12;
            ctx.shadowColor = pink;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }
      }
      for (const point of points) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
        ctx.fillStyle = pink;
        ctx.shadowBlur = 7;
        ctx.shadowColor = orange;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      if (pulse && now - pulse.start > 850) pulse = null;
      schedulePulse(now);
      raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (visible && tabVisible && !disabled && !raf) raf = requestAnimationFrame(draw);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const onPointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
      if (MOTION.heroParallax && finePointer.matches) {
        const bounds = parent.getBoundingClientRect();
        const px = (event.clientX - bounds.left) / bounds.width - 0.5;
        const py = (event.clientY - bounds.top) / bounds.height - 0.5;
        parent.style.setProperty("--hero-parallax-x", `${px * -24}px`);
        parent.style.setProperty("--hero-parallax-y", `${py * -24}px`);
      }
    };
    const onPointerLeave = () => {
      mouse.x = mouse.y = -10000;
      parent.style.setProperty("--hero-parallax-x", "0px");
      parent.style.setProperty("--hero-parallax-y", "0px");
    };
    const onVisibility = () => {
      tabVisible = document.visibilityState === "visible";
      if (tabVisible) start(); else stop();
    };
    const onMotionChange = () => {
      if (reduce.matches) { stop(); canvas.style.display = "none"; }
    };

    readTokens();
    resize();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: 0.01 });
    observer.observe(canvas);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(parent);
    if (finePointer.matches) {
      parent.addEventListener("pointermove", onPointerMove, { passive: true });
      parent.addEventListener("pointerleave", onPointerLeave, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);
    reduce.addEventListener?.("change", onMotionChange);
    start();

    return () => {
      stop();
      observer.disconnect();
      resizeObserver.disconnect();
      parent.removeEventListener("pointermove", onPointerMove);
      parent.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      reduce.removeEventListener?.("change", onMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="synapse-particle-canvas" aria-hidden="true" />;
}
