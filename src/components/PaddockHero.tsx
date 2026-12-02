import { useEffect, useRef } from "react";
import { profile, projects } from "../data";
import { useMode } from "../modes";
import HelmetReveal from "./HelmetReveal";
import HeroCar from "./HeroCar";
import { ModeSwitch } from "./ModeSwitch";
import StartLights from "./StartLights";

/**
 * Paddock hero. A pinned stage you scroll through:
 *   paper wall, giant HADI behind the cut-out  →  the helmet goes on  →
 *   the camera dives into the visor  →  helmet-cam on the grid, with the numbers.
 * Then the stage lets go and the intro card, start lights and the #44 follow.
 */
const shipped = projects.filter((p) => p.status !== "In progress").length;
// Positions count down from the back of the grid; the project count ticks up
const STATS = [
  { v: "P5", k: "Big Bull Trading, national", from: 20, to: 5, pre: "P" },
  { v: "Top 3", k: "Sharjah Innovators Award", from: 20, to: 3, pre: "TOP" },
  { v: String(shipped), k: "Projects shipped", from: 0, to: shipped, pre: "" },
];

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);

export default function PaddockHero() {
  const { mode, cfg } = useMode();
  const pin = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const nums = useRef<(HTMLElement | null)[]>([]);
  const gearRef = useRef<HTMLElement>(null);
  const speedRef = useRef<HTMLElement>(null);
  const msgRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wrap = pin.current;
    const st = stage.current;
    if (!wrap || !st) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // a big blurred layer is costly on phones: keep the launch blur light there
    const maxBlur = window.matchMedia("(max-width: 640px)").matches ? 2.5 : 7;
    // Text the scroll drives is written into elements React renders empty, so the two never fight
    const put = (el: HTMLElement | null, t: string) => {
      if (el && el.textContent !== t) el.textContent = t;
    };
    const root = document.documentElement;
    let raf = 0;
    let last = -1;
    let lastFill = -1;

    const update = () => {
      raf = 0;
      const r = wrap.getBoundingClientRect();
      const total = Math.max(1, wrap.offsetHeight - window.innerHeight);
      const p = clamp(-r.top / total);
      if (p === last) return;
      last = p;
      const helmet = range(p, 0.03, 0.17);
      const zoom = smooth(range(p, 0.13, 0.42));
      const dark = range(p, 0.34, 0.44);
      const visor = smooth(range(p, 0.42, 0.52));
      // race start: revs build, five lights come on one by one, lights out, launch
      const rev = range(p, 0.5, 0.86);
      const lit = p < 0.6 ? 0 : p >= 0.88 ? 0 : Math.min(5, 1 + Math.floor(range(p, 0.6, 0.84) * 5));
      const out = p >= 0.88;
      const launch = smooth(range(p, 0.88, 1));
      const s = st.style;
      s.setProperty("--helmet", helmet.toFixed(3));
      s.setProperty("--name", (1 - range(p, 0.14, 0.26)).toFixed(3));
      // pour the helmet on in the WebGL layer (the <img> below is the no-WebGL fallback)
      if (Math.abs(helmet - lastFill) > 0.0005) {
        lastFill = helmet;
        window.dispatchEvent(new CustomEvent("helmet:fill", { detail: helmet }));
      }
      s.setProperty("--corners", (1 - range(p, 0.0, 0.07)).toFixed(3));
      s.setProperty("--zoom", reduce ? "1" : Math.pow(20, zoom).toFixed(3));
      s.setProperty("--dark", dark.toFixed(3));
      s.setProperty("--visor", visor.toFixed(3));
      s.setProperty("--vs", reduce ? "1" : (1.22 - 0.22 * visor + 0.95 * launch ** 1.6).toFixed(3));
      s.setProperty("--blur", reduce ? "0px" : `${(launch * maxBlur).toFixed(2)}px`);
      s.setProperty("--launch", launch.toFixed(3));
      s.setProperty("--out", range(p, 0.95, 1).toFixed(3));
      s.setProperty("--lit", String(lit));
      // shift lights: revving on the grid, then a sawtooth through the gears after launch
      const gear = out ? Math.min(6, 1 + Math.floor(launch * 5.5)) : 0;
      const rpm = out ? 0.45 + 0.55 * ((launch * 5.5) % 1) : 0.15 + 0.7 * rev;
      s.setProperty("--rpm", String(Math.round(rpm * 15)));
      STATS.forEach((st0, i) => {
        const k = smooth(range(p, 0.5 + i * 0.04, 0.62 + i * 0.04));
        s.setProperty(`--s${i}`, k.toFixed(3));
        const n = reduce ? st0.to : Math.round(st0.from + (st0.to - st0.from) * smooth(range(p, 0.5 + i * 0.04, 0.72 + i * 0.04)));
        put(nums.current[i], String(n));
      });
      put(gearRef.current, gear ? String(gear) : "N");
      put(speedRef.current, String(Math.round(launch ** 1.3 * 214)));
      put(msgRef.current, out ? "LIGHTS OUT" : lit ? `LIGHTS ${lit}/5` : "ON THE GRID");
      // Header colours follow the stage: dark type on paper, light inside the helmet
      const below = r.bottom <= 64;
      root.dataset.hero = below ? "" : dark < 0.5 ? "paper" : "visor";
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    // HADI is a variable font: letters near the cursor squash narrow and light, then spring back
    const letters = Array.from(st.querySelectorAll<HTMLElement>(".pd-l"));
    const fine = window.matchMedia("(pointer: fine)").matches;
    const cur = letters.map(() => 0);
    let mx = -1e4;
    let my = -1e4;
    let lraf = 0;
    const squash = () => {
      lraf = 0;
      let moving = false;
      letters.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const d = Math.hypot(mx - (r.left + r.width / 2), (my - (r.top + r.height / 2)) * 1.4);
        const target = Math.exp(-((d / Math.max(140, r.height * 0.9)) ** 2));
        cur[i] += (target - cur[i]) * 0.14;
        if (Math.abs(target - cur[i]) > 0.002) moving = true;
        el.style.fontStretch = `${(125 - 25 * cur[i]).toFixed(1)}%`;
        el.style.fontWeight = String(Math.round(900 - 380 * cur[i]));
      });
      if (moving) lraf = requestAnimationFrame(squash);
    };
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!lraf) lraf = requestAnimationFrame(squash);
    };
    const onLeave = () => {
      mx = my = -1e4;
      if (!lraf) lraf = requestAnimationFrame(squash);
    };
    if (fine && !reduce) {
      st.addEventListener("pointermove", onMove);
      st.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(lraf);
      st.removeEventListener("pointermove", onMove);
      st.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      delete root.dataset.hero;
    };
  }, []);

  return (
    <section id="top" className="pd-hero relative">
      <div ref={pin} className="pd-pin relative">
        <div ref={stage} className="pd-stage sticky top-0 h-[100svh] overflow-hidden">
          {/* paper wall */}
          <div aria-hidden="true" className="pd-paper absolute inset-0" />

          {/* the surname, behind the head */}
          <h1 className="pd-name pointer-events-none absolute inset-x-0 text-center">
            <span className="sr-only">Mohammed Hadi</span>
            <span aria-hidden="true" className="pd-letters">
              {"HADI".split("").map((ch, i) => (
                <span key={i} className="pd-l" style={{ animationDelay: `${520 + i * 75}ms` }}>
                  <span>{ch}</span>
                </span>
              ))}
            </span>
          </h1>

          {/* the cut-out; a liquid trail under the cursor puts the helmet on, scrolling puts it on for good */}
          <div className="pd-photo-wrap absolute bottom-0 left-1/2">
            <div className="pd-photo relative size-full">
              <img
                src="/media/hadi-cut-light.webp"
                alt="Mohammed Hadi"
                width={960}
                height={960}
                fetchPriority="high"
                decoding="async"
                className="pd-base absolute inset-0 size-full object-contain"
              />
              <HelmetReveal base="/media/hadi-cut-light.webp" src="/media/hadi-suit-cut.webp" />
              <img
                src="/media/hadi-suit-cut.webp"
                alt=""
                aria-hidden="true"
                width={960}
                height={960}
                decoding="async"
                className="pd-helmet pointer-events-none absolute inset-0 size-full object-contain"
              />
            </div>
          </div>

          {/* corner furniture */}
          <div className="pd-corners pointer-events-none absolute inset-x-0 bottom-0">
            <div className="mx-auto flex w-full max-w-[1400px] items-end justify-between gap-6 px-4 pb-5 sm:px-8 sm:pb-8">
              <div className="pd-left">
                <p className="pd-num">44</p>
                <p key={`one-${mode}`} className="mode-in pd-blurb mt-2">
                  {cfg.oneLiner} {cfg.role}.
                </p>
              </div>
              <p className="pd-blurb pd-right hidden text-right sm:block">
                Open to internships
                <br />
                {profile.location}
              </p>
            </div>
          </div>

          {/* inside the helmet */}
          <div aria-hidden="true" className="pd-dark pointer-events-none absolute inset-0" />
          <div className="pd-visor pointer-events-none absolute inset-0">
            <div className="pd-frame">
              <img
                src="/media/visor.webp"
                srcSet="/media/visor-sm.webp 1100w, /media/visor.webp 1920w"
                sizes="(max-aspect-ratio: 1/1) 180vw, 100vw"
                alt="Helmet-cam view of a wet start straight under the start gantry"
                loading="lazy"
                decoding="async"
              />
              <div aria-hidden="true" className="pd-redwash" />
              {/* the five lights on the gantry, painted dark in the photo and lit from here */}
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} aria-hidden="true" className="pd-light" style={{ ["--i" as string]: i, left: `${38.532 + i * 0.624}%` }} />
              ))}
              {/* steering-wheel style shift lights and readout, projected on the visor */}
              <div aria-hidden="true" className="pd-leds">
                {Array.from({ length: 15 }, (_, i) => (
                  <span key={i} style={{ ["--i" as string]: i }} />
                ))}
              </div>
              <div aria-hidden="true" className="pd-readout">
                <span>
                  GEAR <b ref={gearRef} />
                </span>
                <span>
                  <b ref={speedRef} /> KM/H
                </span>
                <span ref={msgRef} className="m" />
              </div>
            </div>
          </div>
          <div aria-hidden="true" className="pd-out pointer-events-none absolute inset-0" />
          <a href="#intro" className="pd-skip">
            Skip intro <span aria-hidden="true">↓</span>
          </a>
          <dl className="pd-stats pointer-events-none absolute inset-x-0 flex justify-center gap-[6vw] px-4">
            {STATS.map((s, i) => (
              <div key={s.v + i} className="pd-stat text-center" style={{ ["--k" as string]: `var(--s${i})`, ["--dx" as string]: i - 1 }}>
                <dt className="sr-only">{s.k}</dt>
                <dd className="pd-stat-v">
                  <span className="sr-only">{s.v}</span>
                  <span aria-hidden="true">
                    {s.pre && <span className={s.pre.length > 1 ? "pd-pre-word" : undefined}>{s.pre}</span>}
                    <span
                      ref={(el) => {
                        nums.current[i] = el;
                      }}
                    />
                  </span>
                </dd>
                <dd aria-hidden="true" className="pd-stat-k">
                  {s.k}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* out of the helmet, onto the grid */}
      <div id="intro" className="pd-grid relative scroll-mt-14 overflow-x-clip pb-[235px] sm:pb-[245px]">
        <div className="mx-auto w-full max-w-[1180px] px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <div className="max-w-2xl">
            <ModeSwitch />
            <p key={`tag-${mode}`} className="mode-in mt-8 flex items-center gap-2 font-display text-sm text-mint">
              <span className="size-2 shrink-0 bg-mint" aria-hidden="true" />
              Open to internships
            </p>
            <p key={`one2-${mode}`} className="mode-in pd-lede mt-3 font-display text-fg">
              {cfg.oneLiner}
            </p>
            <p key={`role-${mode}`} className="mode-in mt-3 text-[15px] leading-snug text-fg-dim sm:text-base">
              {cfg.role}
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <a href={profile.github} target="_blank" rel="noreferrer" className="pixel-button">
                GitHub
              </a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="pixel-button">
                LinkedIn
              </a>
              <a href={`mailto:${profile.email}`} className="pixel-button">
                Email
              </a>
              <a href={profile.resume} target="_blank" rel="noreferrer" className="pixel-button btn-primary text-amber">
                Résumé
              </a>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="liquid-track pointer-events-none absolute inset-x-0 bottom-0 h-[46px] sm:h-[60px]" />
        <HeroCar />
        <div className="absolute inset-x-0 bottom-[62px] sm:bottom-[104px]">
          <div className="mx-auto w-full max-w-[1180px] px-4 sm:px-6 lg:px-8">
            <StartLights />
          </div>
        </div>
      </div>
    </section>
  );
}
