import { useEffect, useState } from "react";
import { MOTION } from "../lib/motionConfig";

const CARD_SELECTOR = ".track-card,.prize-main-card,.mentor-card,.partner-card,.highlight-card,.stat-item";

export default function GlobalMotion() {
  const [splashVisible, setSplashVisible] = useState(false);

  useEffect(() => {
    if (!MOTION.enabled) return undefined;
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let scrollPending = false;
    let splashTimer = 0;
    let splashStarted = false;

    const updateProgress = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      const bar = document.querySelector(".motion-scroll-progress");
      if (bar) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
      const navbar = document.querySelector(".navbar");
      if (navbar && MOTION.navbarScroll) navbar.classList.toggle("navbar-scrolled", window.scrollY > 24);
      scrollPending = false;
    };
    const onScroll = () => {
      if (scrollPending) return;
      scrollPending = true;
      raf = requestAnimationFrame(updateProgress);
    };

    const finePointer = window.matchMedia("(pointer: fine)");
    const onPointerMove = (event) => {
      if (reduceMotion.matches || !finePointer.matches || !MOTION.cursorSpotlight) return;
      const card = event.target.closest?.(CARD_SELECTOR);
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty("--spot-x", `${x}%`);
      card.style.setProperty("--spot-y", `${y}%`);
      if (MOTION.cardTilt) {
        const rotateY = ((event.clientX - rect.left) / rect.width - .5) * 12;
        const rotateX = -((event.clientY - rect.top) / rect.height - .5) * 12;
        card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
      }
      card.classList.add("motion-card-active");
    };
    const onPointerOut = (event) => {
      const card = event.target.closest?.(CARD_SELECTOR);
      if (!card || card.contains(event.relatedTarget)) return;
      card.style.transform = "";
      card.classList.remove("motion-card-active");
    };

    const revealObserver = !reduceMotion.matches && MOTION.sectionReveal && "IntersectionObserver" in window
      ? new IntersectionObserver((entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          });
        }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" })
      : null;

    if (!reduceMotion.matches && MOTION.sectionReveal) {
      const sections = document.querySelectorAll("main > section:not(.hero)");
      sections.forEach((section) => {
        section.classList.add("motion-section");
        const targets = [];
        if (section.matches(".stats-section,.countdown-section")) targets.push(section);
        else {
          const heading = section.querySelector(".section-heading");
          const intro = section.querySelector(".about-lead,.partners-intro,.schedule-intro,.prizes-intro,.tracks-intro,.mentors-intro,.faq-intro");
          if (heading) targets.push(heading);
          if (intro) targets.push(intro);
          section.querySelectorAll(".track-card,.prize-main-card,.mentor-card,.partner-card,.schedule-item,.highlight-card,.faq-item,.about-highlight").forEach((item) => targets.push(item));
          if (!targets.length) targets.push(section.firstElementChild || section);
        }
        targets.forEach((target, index) => {
          target.classList.add("motion-reveal");
          target.style.setProperty("--reveal-index", Math.min(index, 8));
          if (revealObserver) revealObserver.observe(target);
          else target.classList.add("is-revealed");
        });
        section.querySelectorAll(".section-heading-line").forEach((line) => line.classList.add("motion-heading-line"));
      });
      document.querySelectorAll(".hero-content > *").forEach((node, index) => {
        node.classList.add("hero-load-reveal");
        node.style.setProperty("--hero-reveal-index", index);
      });
      document.querySelectorAll(".footer-main > *, .footer-coordinator-block").forEach((node, index) => {
        node.classList.add("motion-reveal");
        node.style.setProperty("--reveal-index", index);
        if (revealObserver) revealObserver.observe(node);
        else node.classList.add("is-revealed");
      });
    } else {
      document.querySelectorAll(".motion-reveal,.hero-load-reveal").forEach((node) => node.classList.add("is-revealed"));
    }

    const activeSections = ["about", "tracks", "schedule", "prizes", "mentors", "sponsors"];
    const activeObserver = !reduceMotion.matches && MOTION.activeNavigation && "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            document.querySelectorAll(".navbar-link").forEach((link) => {
              const active = link.dataset.section === entry.target.id;
              link.classList.toggle("active", active);
              if (active) link.setAttribute("aria-current", "location");
              else link.removeAttribute("aria-current");
            });
          });
        }, { rootMargin: "-20% 0px -65% 0px" })
      : null;
    activeSections.forEach((id) => {
      const node = document.getElementById(id);
      if (node && activeObserver) activeObserver.observe(node);
    });

    const skipSplash = () => {
      if (!splashStarted) return;
      setSplashVisible(false);
      window.clearTimeout(splashTimer);
      document.removeEventListener("keydown", skipSplash);
      document.removeEventListener("pointerdown", skipSplash);
    };
    if (MOTION.introSplash && !reduceMotion.matches) {
      let alreadyShown = false;
      try { alreadyShown = sessionStorage.getItem("synapse-intro-seen") === "1"; } catch {}
      if (!alreadyShown) {
        splashStarted = true;
        try { sessionStorage.setItem("synapse-intro-seen", "1"); } catch {}
        setSplashVisible(true);
        document.addEventListener("keydown", skipSplash, { once: true });
        document.addEventListener("pointerdown", skipSplash, { once: true });
        splashTimer = window.setTimeout(skipSplash, 1050);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    updateProgress();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("keydown", skipSplash);
      document.removeEventListener("pointerdown", skipSplash);
      window.clearTimeout(splashTimer);
      if (raf) cancelAnimationFrame(raf);
      revealObserver?.disconnect();
      activeObserver?.disconnect();
    };
  }, []);

  return (
    <>
      <div className="motion-scroll-progress" aria-hidden="true" />
      <div className="motion-ambient" aria-hidden="true"><span /><i /></div>
      <div className="motion-neural-divider" aria-hidden="true" />
      {splashVisible && (
        <button className="motion-intro-splash" type="button" onClick={() => setSplashVisible(false)} aria-label="Skip intro animation">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M70 23 C57 10 28 16 25 35 C22 52 67 47 70 65 C73 86 42 91 25 75" />
          </svg>
          <span>SYNAPSE</span>
        </button>
      )}
    </>
  );
}
